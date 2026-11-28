import {
  AUGMENT_CARD_COUNTS,
  AUGMENT_LAYOUT_REFERENCE_HEIGHT as REFERENCE_HEIGHT,
  getAugmentCardOffsetsX
} from '@shared/utils/augment-card-layout'

// Title strip and probe points, in the same 1440p units as the shared card geometry.
const TITLE_HALF_WIDTH = 170
const TITLE_TOP = 565
const TITLE_HEIGHT = 55

/** Points inside the empty lower body of each card (below the description text). */
const PROBE_OFFSETS_X = [-120, 0, 120]
const PROBE_Y = [800, 820, 840, 860]

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface BgraBitmap {
  data: Buffer | Uint8Array
  width: number
  height: number
}

export function getCardTitleRects(width: number, height: number, count = 3): Rect[] {
  const scale = height / REFERENCE_HEIGHT

  return getAugmentCardOffsetsX(count).map((offsetX) => {
    const centerX = width / 2 + offsetX * scale
    return {
      x: Math.round(centerX - TITLE_HALF_WIDTH * scale),
      y: Math.round(TITLE_TOP * scale),
      width: Math.round(TITLE_HALF_WIDTH * 2 * scale),
      height: Math.round(TITLE_HEIGHT * scale)
    }
  })
}

// The card body is a distinctive near-black teal, e.g. rgb(2, 19, 22). Requiring red to be almost
// absent and green/blue to sit slightly above it rejects the neutral dark gray of ordinary game
// dialogs (e.g. the options menu, rgb(22, 32, 33)) that occupy the same screen area.
function isCardBodyColor(red: number, green: number, blue: number) {
  return (
    red <= 8 &&
    green >= 12 &&
    green <= 30 &&
    blue >= 12 &&
    blue <= 30 &&
    green - red >= 8 &&
    blue - red >= 8
  )
}

/** Whether each of `count` evenly spaced cards shows the dark card body at the probe points. */
function getCardBodyHits({ data, width, height }: BgraBitmap, count: number) {
  const scale = height / REFERENCE_HEIGHT

  return getAugmentCardOffsetsX(count).map((offsetX) => {
    const centerX = width / 2 + offsetX * scale
    let hits = 0
    let total = 0

    for (const probeX of PROBE_OFFSETS_X) {
      for (const probeY of PROBE_Y) {
        const x = Math.round(centerX + probeX * scale)
        const y = Math.round(probeY * scale)
        total += 1

        if (x < 0 || x >= width || y < 0 || y >= height) {
          continue
        }

        const offset = (y * width + x) * 4
        // BGRA
        if (isCardBodyColor(data[offset + 2], data[offset + 1], data[offset])) {
          hits += 1
        }
      }
    }

    return hits / total >= 0.65
  })
}

/**
 * Cheap check (a handful of pixel reads per layout) of which augment selection screen is on
 * screen, so the expensive OCR only runs when there is something to read. Returns the number of
 * cards (4 or 3), or null when no selection screen is up.
 *
 * Layouts are tried with the most cards first: the middle cards of a 4-card screen sit in the gaps
 * of a 3-card layout, and vice versa, so only the right layout lights up nearly all its cards.
 */
export function detectAugmentCardCount(bitmap: BgraBitmap): number | null {
  for (const count of AUGMENT_CARD_COUNTS) {
    const matching = getCardBodyHits(bitmap, count).filter(Boolean).length
    // tolerate one card hidden by a hover glow or overlap
    if (matching >= count - 1 && matching >= 2) {
      return count
    }
  }

  return null
}

export function isAugmentSelectionVisible(bitmap: BgraBitmap) {
  return detectAugmentCardCount(bitmap) !== null
}

/**
 * Cheap per-card fingerprint of the title region, computed straight from the (possibly low
 * resolution) frame. Changes when a title changes, e.g. after a reroll, without any OCR work.
 */
export function getTitleFingerprints({ data, width, height }: BgraBitmap, count = 3) {
  return getCardTitleRects(width, height, count).map((rect) => {
    let hash = 2166136261

    for (let y = Math.max(0, rect.y); y < Math.min(height, rect.y + rect.height); y += 1) {
      for (let x = Math.max(0, rect.x); x < Math.min(width, rect.x + rect.width); x += 1) {
        const offset = (y * width + x) * 4
        const luminance = (data[offset] + data[offset + 1] * 2 + data[offset + 2]) >> 2
        // quantised so capture noise does not change the hash
        hash = Math.imul(hash ^ (luminance >> 5), 16777619) >>> 0
      }
    }

    return hash
  })
}
