import type { ChampionDataOverview } from '@shared/data-adapter/champion-data'
import { describe, expect, it, vi } from 'vitest'

import type { ChampionDataMain } from '../champion-data'
import { AugmentStatsLoader } from './augment-stats-loader'

function augment(augmentId: number, overrides: Record<string, unknown> = {}) {
  return {
    augmentId,
    tier: 2,
    rank: 10,
    rankChange: null,
    performanceScore: null,
    performance: {
      games: null,
      wins: null,
      winRate: 0.55,
      pickRate: 0.1,
      rank: 3,
      averagePlacement: null,
      firstPlaceRate: null
    },
    popularity: 0.1,
    bestChampionIds: [],
    ...overrides
  }
}

function makeLoader() {
  const tencentOverview = {
    metadata: {},
    sections: {
      champions: [{ championId: 7, mayhem: { lowestRankAugmentIds: [1211] } }],
      augments: [augment(1211)]
    }
  } as unknown as ChampionDataOverview

  const championData = {
    loadOverview: vi.fn(async () => ({ status: 'success', data: tencentOverview })),
    loadDetails: vi.fn(async () => ({
      status: 'success',
      data: {
        sections: { augments: [augment(1211, { tier: 1, performanceScore: 56.2, popularity: 12 })] }
      }
    }))
  } as unknown as ChampionDataMain

  const logger = { info: vi.fn(), warn: vi.fn() } as never
  return { loader: new AugmentStatsLoader(championData, logger), championData }
}

describe('AugmentStatsLoader', () => {
  it('uses the augment id each source actually has data for when a name maps to several ids', async () => {
    const { loader } = makeLoader()

    const stats = await loader.getCardStats([211, 1211], 7)

    expect(stats.tencent).toMatchObject({ augmentId: 1211, winRate: 0.55, winRank: 3 })
    expect(stats.opgg).toMatchObject({ augmentId: 1211, tier: 1, performanceScore: 56.2 })
  })

  it("flags augments Tencent lists as the champion's top picks, only for that champion", async () => {
    const { loader } = makeLoader()

    expect((await loader.getCardStats([1211], 7)).tencent?.isChampionTopPick).toBe(true)
    expect((await loader.getCardStats([1211], 99)).tencent?.isChampionTopPick).toBe(false)
  })

  it('returns no stats for an augment neither source knows', async () => {
    const { loader } = makeLoader()

    expect(await loader.getCardStats([999999], 7)).toEqual({ tencent: null, opgg: null })
  })

  it('does not refetch within the cache window', async () => {
    const { loader, championData } = makeLoader()

    await loader.getCardStats([1211], 7)
    await loader.getCardStats([1211], 7)

    expect(championData.loadOverview).toHaveBeenCalledTimes(1)
    expect(championData.loadDetails).toHaveBeenCalledTimes(1)
  })
})
