<template>
  <div
    class="box-border flex h-56 w-110 flex-col rounded-xl border-2 border-[#c8aa6e] bg-[#061012]/90 px-5 py-3 text-white"
  >
    <div class="truncate text-2xl leading-tight font-bold">{{ augmentName }}</div>

    <div class="mt-1 flex items-center gap-2">
      <span class="text-xl font-medium text-[#8fb9d9]">OP.GG</span>
      <span
        v-if="opggTopPick"
        class="rounded-full bg-[#f0c04a] px-2.5 py-0.5 text-sm font-medium text-[#1a1405]"
      >
        {{ t('augmentOverlay.topPick') }}
      </span>
      <span class="ml-auto text-lg tracking-widest text-[#a09b8c]">{{ championName }}</span>
    </div>

    <div v-if="stats.opgg" class="mt-1 text-4xl leading-tight font-medium">
      {{ t('augmentOverlay.opggLine', { tier: stats.opgg.tier ?? '-', score: performanceScore }) }}
    </div>
    <div v-else class="mt-1 text-3xl leading-tight text-[#6b7478]">
      {{ t('augmentOverlay.noData') }}
    </div>

    <div class="my-2 h-px bg-[#3a4a4e]" />

    <div class="flex items-center gap-2">
      <span class="text-xl font-medium text-[#e0a860]">TENCENT</span>
      <span
        v-if="stats.tencent?.isChampionTopPick"
        class="rounded-full bg-[#f0c04a] px-2.5 py-0.5 text-sm font-medium text-[#1a1405]"
      >
        {{ t('augmentOverlay.topPick') }}
      </span>
    </div>

    <div v-if="stats.tencent" class="text-xl text-[#c9d1d3]">
      {{
        t('augmentOverlay.tencentLine', {
          rank: stats.tencent.winRank ?? '-',
          total: stats.tencent.totalAugments,
          winRate: formatFractionPercent(stats.tencent.winRate),
          pickRate: formatFractionPercent(stats.tencent.pickRate)
        })
      }}
    </div>
    <div v-else class="text-xl text-[#6b7478]">{{ t('augmentOverlay.noData') }}</div>
  </div>
</template>

<script setup lang="ts">
import type { AugmentCardStats } from '@shared/types/augment-detection'
import { formatFractionPercent, isOpggTopPick } from '@shared/utils/augment-stats'
import { useTranslation } from 'i18next-vue'
import { computed } from 'vue'

const props = defineProps<{
  augmentName: string | null
  stats: AugmentCardStats
  championName: string | null
}>()

const { t } = useTranslation()

const opggTopPick = computed(() => isOpggTopPick(props.stats.opgg?.tier))
const performanceScore = computed(() => props.stats.opgg?.performanceScore?.toFixed(1) ?? '-')
</script>
