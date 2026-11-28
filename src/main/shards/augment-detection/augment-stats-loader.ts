import type { ChampionAugment, ChampionDataQuery } from '@shared/data-adapter/champion-data'
import type { AugmentCardStats } from '@shared/types/augment-detection'

import type { ChampionDataMain } from '../champion-data'
import type { AkariLogger } from '../logger-factory'

const CACHE_TTL = 30 * 60 * 1000

const OPGG_QUERY: ChampionDataQuery = { source: 'opgg', mode: 'aram_mayhem' }
const TENCENT_QUERY: ChampionDataQuery = { source: 'qq101', mode: 'aram_mayhem' }

interface Cached<T> {
  loadedAt: number
  value: T
}

interface TencentSnapshot {
  augments: Map<number, ChampionAugment>
  /** championId -> augment ids Tencent lists as that champion's best */
  championTopPicks: Map<number, Set<number>>
}

function isFresh<T>(entry: Cached<T> | undefined): entry is Cached<T> {
  return !!entry && Date.now() - entry.loadedAt < CACHE_TTL
}

/**
 * Loads and caches the stats shown for a detected augment. OP.GG only has per-champion tier
 * and score; Tencent only has global winrate/pickrate plus a per-champion "best augments"
 * list, so the two are fetched independently and a missing source simply yields null.
 */
export class AugmentStatsLoader {
  private _tencent: Cached<TencentSnapshot> | undefined
  private _tencentPending: Promise<TencentSnapshot | null> | null = null

  private readonly _opgg = new Map<number, Cached<Map<number, ChampionAugment>>>()
  private readonly _opggPending = new Map<number, Promise<Map<number, ChampionAugment> | null>>()

  constructor(
    private readonly _championData: ChampionDataMain,
    private readonly _logger: AkariLogger
  ) {}

  /** Warms both caches; safe to call repeatedly. */
  async prefetch(championId: number | null) {
    await Promise.all([
      this._loadTencent(),
      championId ? this._loadOpgg(championId) : Promise.resolve(null)
    ])
  }

  async getCardStats(augmentIds: number[], championId: number | null): Promise<AugmentCardStats> {
    const [tencent, opgg] = await Promise.all([
      this._loadTencent(),
      championId ? this._loadOpgg(championId) : Promise.resolve(null)
    ])

    // One augment name can map to several ids; use the first id the source actually has data for.
    const tencentId = tencent ? augmentIds.find((id) => tencent.augments.has(id)) : undefined
    const tencentAugment = tencentId === undefined ? undefined : tencent!.augments.get(tencentId)

    const opggId = opgg ? augmentIds.find((id) => opgg.has(id)) : undefined
    const opggAugment = opggId === undefined ? undefined : opgg!.get(opggId)

    return {
      tencent:
        tencentId !== undefined && tencentAugment
          ? {
              augmentId: tencentId,
              tier: tencentAugment.tier,
              winRate: tencentAugment.performance.winRate,
              pickRate: tencentAugment.performance.pickRate,
              winRank: tencentAugment.performance.rank,
              pickRank: tencentAugment.rank,
              totalAugments: tencent!.augments.size,
              isChampionTopPick:
                !!championId && !!tencent!.championTopPicks.get(championId)?.has(tencentId)
            }
          : null,
      opgg:
        opggId !== undefined && opggAugment
          ? {
              augmentId: opggId,
              tier: opggAugment.tier,
              performanceScore: opggAugment.performanceScore,
              popularity: opggAugment.popularity
            }
          : null
    }
  }

  private async _loadTencent() {
    if (isFresh(this._tencent)) {
      return this._tencent.value
    }

    this._tencentPending ??= this._fetchTencent().finally(() => {
      this._tencentPending = null
    })
    return this._tencentPending
  }

  private async _fetchTencent(): Promise<TencentSnapshot | null> {
    try {
      const result = await this._championData.loadOverview(TENCENT_QUERY)
      if (result.status !== 'success') {
        this._logger.info('Tencent Mayhem data unavailable for augment stats')
        return null
      }

      const augments = new Map<number, ChampionAugment>()
      for (const augment of result.data.sections.augments ?? []) {
        augments.set(augment.augmentId, augment)
      }

      const championTopPicks = new Map<number, Set<number>>()
      for (const champion of result.data.sections.champions) {
        championTopPicks.set(
          champion.championId,
          new Set(champion.mayhem?.lowestRankAugmentIds ?? [])
        )
      }

      const snapshot = { augments, championTopPicks }
      this._tencent = { loadedAt: Date.now(), value: snapshot }
      return snapshot
    } catch (error) {
      this._logger.warn(`Failed to load Tencent Mayhem augment stats: ${(error as Error).message}`)
      return null
    }
  }

  private async _loadOpgg(championId: number) {
    const cached = this._opgg.get(championId)
    if (isFresh(cached)) {
      return cached.value
    }

    let pending = this._opggPending.get(championId)
    if (!pending) {
      pending = this._fetchOpgg(championId).finally(() => {
        this._opggPending.delete(championId)
      })
      this._opggPending.set(championId, pending)
    }
    return pending
  }

  private async _fetchOpgg(championId: number) {
    try {
      const result = await this._championData.loadDetails(OPGG_QUERY, championId)
      if (result.status !== 'success') {
        this._logger.info(`OP.GG Mayhem data unavailable for champion ${championId}`)
        return null
      }

      const augments = new Map<number, ChampionAugment>()
      for (const augment of result.data.sections.augments ?? []) {
        augments.set(augment.augmentId, augment)
      }

      this._opgg.set(championId, { loadedAt: Date.now(), value: augments })
      return augments
    } catch (error) {
      this._logger.warn(
        `Failed to load OP.GG Mayhem augments for champion ${championId}: ${(error as Error).message}`
      )
      return null
    }
  }
}
