<template>
  <div v-if="store.overlayVisible && result" class="relative size-full">
    <SetupInAppScope />
    <template v-for="(anchor, index) in anchors" :key="index">
      <div
        v-if="result.cards[index]?.stats"
        class="absolute"
        :style="{
          left: `${anchor.centerX - (PANEL_WIDTH * anchor.scale) / 2}px`,
          top: `${anchor.top - (PANEL_GAP + PANEL_HEIGHT) * anchor.scale}px`,
          width: `${PANEL_WIDTH * anchor.scale}px`,
          height: `${PANEL_HEIGHT * anchor.scale}px`
        }"
      >
        <AugmentStatsPanel
          class="origin-top-left"
          :style="{ transform: `scale(${anchor.scale})` }"
          :augment-name="result.cards[index].match?.name ?? null"
          :stats="result.cards[index].stats!"
          :champion-name="result.championName"
        />
      </div>
    </template>
  </div>
  <SetupInAppScope v-else />
</template>

<script setup lang="ts">
import { useAugmentDetectionStore } from '@renderer-shared/shards/augment-detection/store'
import { SetupInAppScope } from '@renderer-shared/shards/setup-in-app-scope/setup-in-app-scope-component'
import { getAugmentCardAnchors } from '@shared/utils/augment-card-layout'
import { useWindowSize } from '@vueuse/core'
import { computed } from 'vue'

import AugmentStatsPanel from './components/AugmentStatsPanel.vue'

// Panel size and its gap above the card, in 1440p design units (matches h-56 / w-110 in the panel).
const PANEL_WIDTH = 440
const PANEL_HEIGHT = 224
const PANEL_GAP = 20

const store = useAugmentDetectionStore()
const { width, height } = useWindowSize()

const result = computed(() => store.lastResult)
const anchors = computed(() =>
  getAugmentCardAnchors(width.value, height.value, result.value?.cards.length ?? 3)
)
</script>
