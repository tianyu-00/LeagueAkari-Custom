import type {
  AugmentCardDetection,
  AugmentDetectionDebugCapture,
  AugmentDetectionResult,
  AugmentOcrLanguage
} from '@shared/types/augment-detection'
import { nativeImage } from 'electron'
import { compareShallow } from 'mobx'

import { AugmentCaptureExecutor, type CapturedFrame } from './augment-capture-executor'
import {
  type AugmentNameIndex,
  buildAugmentNameIndex,
  inferOcrLanguageFromNames,
  matchAugmentName
} from './augment-name-matcher'
import { AugmentOcrExecutor, type OcrLanguage } from './augment-ocr-executor'
import { AugmentStatsLoader } from './augment-stats-loader'
import {
  type Rect,
  detectAugmentCardCount,
  getCardTitleRects,
  getTitleFingerprints
} from './card-layout'
import { AUGMENT_DETECTION_POLL_INTERVAL, type AugmentDetectionMainContext } from './context'
import { preprocessTitleStrip } from './title-strip'

/** Title glyphs read best at about their 1440p size; scale smaller frames up to match it. */
const OCR_REFERENCE_HEIGHT = 1440
/** Glyph-size multipliers tried in order until a title matches; the first read is the cheapest. */
const OCR_SCALE_MULTIPLIERS = [1, 2, 3]
/** Width of the cheap probe frame; wide enough to sample the card body and title regions. */
const PROBE_WIDTH = 640
const PREVIEW_WIDTH = 960
/** How long a manual capture keeps the overlay on screen when no game is polling. */
const PREVIEW_OVERLAY_MS = 8000

export class AugmentDetectionController {
  private readonly _capture = new AugmentCaptureExecutor()
  private readonly _ocr: AugmentOcrExecutor
  private readonly _statsLoader: AugmentStatsLoader

  private _timer: NodeJS.Timeout | null = null
  private _previewTimer: NodeJS.Timeout | null = null
  private _isScanning = false
  private _lastFingerprints: number[] = []
  private _nameIndex: AugmentNameIndex | null = null
  private _nameIndexSource: unknown = null

  constructor(private readonly _context: AugmentDetectionMainContext) {
    this._ocr = new AugmentOcrExecutor(_context.logger)
    this._statsLoader = new AugmentStatsLoader(_context.championData, _context.logger)
  }

  watch() {
    const { leagueClient, mobxUtils, settings } = this._context

    mobxUtils.reaction(
      () => [settings.enabled, leagueClient.data.gameflow.phase] as const,
      ([enabled, phase]) => {
        if (enabled && phase === 'InProgress') {
          this._startPolling()
        } else {
          this._stopPolling()
          this._context.state.setOverlayVisible(false)
          this._context.state.setStatus(enabled ? 'idle' : 'disabled')
          this._lastFingerprints = []
        }
      },
      { equals: compareShallow, fireImmediately: true }
    )
  }

  async dispose() {
    this._stopPolling()
    this._clearPreviewTimer()
    await this._ocr.dispose()
  }

  /** Debug entry point: captures right now, ignores the selection-frame check, returns a preview. */
  async captureNow(): Promise<AugmentDetectionDebugCapture> {
    const { result, previewImage } = await this._scan({ force: true })
    this._schedulePreviewHide()
    return { result: result!, previewImage: previewImage! }
  }

  /**
   * A manual capture shows the overlay too. Polling is not running outside a game, so nothing
   * else would ever hide it again; take it down after a few seconds unless polling owns it.
   */
  private _schedulePreviewHide() {
    this._clearPreviewTimer()
    if (this._timer) {
      return
    }

    this._previewTimer = setTimeout(() => {
      this._previewTimer = null
      if (!this._timer) {
        this._context.state.setOverlayVisible(false)
        this._context.state.setStatus(this._context.settings.enabled ? 'idle' : 'disabled')
      }
    }, PREVIEW_OVERLAY_MS)
  }

  private _clearPreviewTimer() {
    if (this._previewTimer) {
      clearTimeout(this._previewTimer)
      this._previewTimer = null
    }
  }

  private _startPolling() {
    if (this._timer) {
      return
    }

    this._context.logger.info('Augment detection polling started')
    void this._statsLoader.prefetch(this._getCurrentChampionId())
    this._context.state.setStatus('idle')
    this._timer = setInterval(() => void this._pollOnce(), AUGMENT_DETECTION_POLL_INTERVAL)
  }

  private _stopPolling() {
    if (this._timer) {
      clearInterval(this._timer)
      this._timer = null
      this._context.logger.info('Augment detection polling stopped')
    }
  }

  private async _pollOnce() {
    if (this._isScanning) {
      return
    }

    try {
      const { result } = await this._scan({ force: false })
      if (result) {
        this._context.state.setLastResult(result)
      }
    } catch (error) {
      this._context.logger.warn(`Augment detection failed: ${(error as Error).message}`)
      this._context.state.setStatus('error', (error as Error).message)
    }
  }

  private _resolveLanguage(setting: AugmentOcrLanguage): OcrLanguage {
    if (setting !== 'auto') {
      return setting
    }

    const augments = this._context.leagueClient.data.gameData.augments
    return inferOcrLanguageFromNames(Object.values(augments).map((augment) => augment.nameTRA))
  }

  private _getCurrentChampionId() {
    const { leagueClient } = this._context
    const puuid = leagueClient.data.summoner.me?.puuid
    const selections = leagueClient.data.gameflow.session?.gameData.playerChampionSelections
    const championId = selections?.find((selection) => selection.puuid === puuid)?.championId
    return championId || null
  }

  private _getNameIndex() {
    const augments = this._context.leagueClient.data.gameData.augments
    if (this._nameIndexSource !== augments) {
      this._nameIndex = buildAugmentNameIndex(
        Object.values(augments).map((augment) => ({ id: augment.id, name: augment.nameTRA }))
      )
      this._nameIndexSource = augments
    }

    return this._nameIndex!
  }

  private async _scan({ force }: { force: boolean }) {
    this._isScanning = true
    const { state } = this._context

    try {
      if (force) {
        // Debug capture: full resolution, no frame check, with a preview image.
        const frame = await this._capture.capturePrimaryDisplay()
        const detectedCount = detectAugmentCardCount(frame)
        const previewImage = `data:image/jpeg;base64,${frame.image
          .resize({ width: PREVIEW_WIDTH })
          .toJPEG(80)
          .toString('base64')}`
        this._lastFingerprints = []
        // Without a recognised screen, read the usual three title regions anyway for debugging.
        const result = await this._recognize(frame, detectedCount ?? 3, detectedCount !== null)
        return { result, previewImage }
      }

      // Stage 1: a tiny frame answers "is the selection screen up, and did a title change?".
      const probe = await this._capture.capturePrimaryDisplay({ maxWidth: PROBE_WIDTH })
      const cardCount = detectAugmentCardCount(probe)
      if (cardCount === null) {
        state.setOverlayVisible(false)
        state.setStatus('idle')
        this._lastFingerprints = []
        return { result: null, previewImage: undefined }
      }

      const fingerprints = getTitleFingerprints(probe, cardCount)
      const unchanged =
        this._lastFingerprints.length === fingerprints.length &&
        fingerprints.every((value, i) => value === this._lastFingerprints[i])
      if (unchanged) {
        state.setStatus('detected')
        return { result: null, previewImage: undefined }
      }

      // Stage 2: first appearance or a changed title; take a full frame and read it.
      const frame = await this._capture.capturePrimaryDisplay()
      const result = await this._recognize(frame, cardCount, true)
      this._lastFingerprints = fingerprints
      return { result, previewImage: undefined }
    } finally {
      this._isScanning = false
    }
  }

  private async _recognize(frame: CapturedFrame, cardCount: number, selectionVisible: boolean) {
    const startedAt = Date.now()
    const { state, settings } = this._context
    const language = this._resolveLanguage(settings.ocrLanguage)

    state.setStatus('scanning')

    const nameIndex = this._getNameIndex()
    const championId = this._getCurrentChampionId()
    const baseScale = Math.max(1, OCR_REFERENCE_HEIGHT / frame.height)
    const prepareStrip = (rect: Rect, scale: number) => {
      const strip = frame.image
        .crop(rect)
        .resize({ width: Math.round(rect.width * scale), quality: 'best' })
      const size = strip.getSize()
      const prepared = preprocessTitleStrip({
        data: strip.toBitmap(),
        width: size.width,
        height: size.height
      })
      const png = nativeImage
        .createFromBitmap(prepared.bitmap, { width: size.width, height: size.height })
        .toPNG()
      return { hasText: prepared.hasText, png }
    }

    const cards: AugmentCardDetection[] = []
    for (const [index, rect] of getCardTitleRects(frame.width, frame.height, cardCount).entries()) {
      const first = prepareStrip(rect, baseScale)
      const titleImage = `data:image/png;base64,${first.png.toString('base64')}`

      if (!first.hasText) {
        cards.push({
          index,
          ocrText: '',
          ocrConfidence: 0,
          match: null,
          candidates: [],
          stats: null,
          titleImage
        })
        continue
      }

      // The OCR model reads some titles (especially short ones) only at a different glyph size,
      // so retry at larger sizes until a title matches the catalog.
      let best: {
        text: string
        confidence: number
        matched: ReturnType<typeof matchAugmentName>
      } | null = null
      for (const multiplier of OCR_SCALE_MULTIPLIERS) {
        const png = multiplier === 1 ? first.png : prepareStrip(rect, baseScale * multiplier).png
        const { text, confidence } = await this._ocr.recognize(png, language)
        const matched = matchAugmentName(text, nameIndex)
        if (!best || (matched.match && !best.matched.match)) {
          best = { text, confidence, matched }
        }
        if (matched.match) {
          break
        }
      }

      const { text, confidence, matched } = best!
      const stats = matched.match
        ? await this._statsLoader.getCardStats(matched.match.augmentIds, championId)
        : null
      cards.push({
        index,
        ocrText: text.replace(/\s/g, ''),
        ocrConfidence: Math.round(confidence),
        match: matched.match,
        candidates: matched.candidates,
        stats,
        titleImage
      })
    }

    const result: AugmentDetectionResult = {
      capturedAt: startedAt,
      screenWidth: frame.width,
      screenHeight: frame.height,
      selectionVisible,
      cards,
      durationMs: Date.now() - startedAt,
      ocrLanguage: language,
      championId,
      championName: championId
        ? (this._context.leagueClient.data.gameData.champions[championId]?.name ?? null)
        : null
    }

    state.setStatus('detected')
    state.setLastResult(result)
    state.setOverlayVisible(selectionVisible)
    return result
  }
}
