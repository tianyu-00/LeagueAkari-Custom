<template>
  <div class="box-border flex h-full flex-col gap-3 overflow-auto p-4">
    <div class="flex shrink-0 flex-wrap items-center gap-3">
      <NSwitch :value="store.settings.enabled" @update:value="detection.setEnabled($event)" />
      <span class="text-sm">Auto-detect while in a game</span>
      <NSwitch
        :value="store.settings.overlayEnabled"
        @update:value="detection.setOverlayEnabled($event)"
      />
      <span class="text-sm">Show overlay</span>
      <NSelect
        class="w-40"
        size="small"
        :value="store.settings.ocrLanguage"
        :options="languageOptions"
        @update:value="detection.setOcrLanguage($event)"
      />
      <NButton type="primary" size="small" :loading="isCapturing" @click="handleCaptureNow">
        Capture now
      </NButton>
      <NTag size="small" :type="statusType">{{ store.status }}</NTag>
      <span v-if="store.errorMessage" class="text-xs text-red-500">{{ store.errorMessage }}</span>
    </div>

    <div class="text-xs text-black/60 dark:text-white/60">
      "Capture now" ignores the selection-frame check and always reads the three title regions, so
      it can be used while the augment screen is open or to test other screens. The game must be in
      Borderless mode.
    </div>

    <div v-if="captureError" class="text-sm text-red-500">{{ captureError }}</div>

    <template v-if="result">
      <div class="text-xs text-black/60 dark:text-white/60">
        {{ result.screenWidth }}×{{ result.screenHeight }} · selection frame
        {{ result.selectionVisible ? 'detected' : 'not detected' }} · OCR {{ result.ocrLanguage }} ·
        {{ result.durationMs }} ms · {{ new Date(result.capturedAt).toLocaleTimeString() }} ·
        champion {{ result.championName ?? '(unknown)' }}
      </div>

      <div
        class="grid grid-cols-1 gap-3 xl:[grid-template-columns:repeat(var(--card-count),minmax(0,1fr))]"
        :style="{ '--card-count': result.cards.length }"
      >
        <div
          v-for="card in result.cards"
          :key="card.index"
          class="flex flex-col gap-2 rounded border border-black/10 p-3 dark:border-white/10"
        >
          <img :src="card.titleImage" class="w-full rounded bg-white" alt="OCR input" />
          <div class="text-sm">
            OCR: <b>{{ card.ocrText || '(no text)' }}</b>
            <span class="text-black/50 dark:text-white/50"> · conf {{ card.ocrConfidence }}</span>
          </div>
          <div v-if="card.match" class="text-sm">
            <NTag size="small" :type="card.match.exact ? 'success' : 'warning'">
              {{ card.match.exact ? 'exact' : 'fuzzy' }}
            </NTag>
            <b class="ml-1">{{ card.match.name }}</b>
            <span class="text-black/50 dark:text-white/50">
              · ids {{ card.match.augmentIds.join(', ') }}
            </span>
          </div>
          <div v-else class="text-sm text-red-500">No confident match</div>
          <div v-if="card.stats" class="flex flex-col gap-1 text-sm">
            <div v-if="card.stats.opgg">
              <b>OP.GG</b> · tier {{ card.stats.opgg.tier ?? '-' }} · perf
              {{ card.stats.opgg.performanceScore?.toFixed(1) ?? '-' }} · pick
              {{ formatPercent(card.stats.opgg.popularity) }}
              <span class="text-xs text-black/50 dark:text-white/50">
                (id {{ card.stats.opgg.augmentId }})
              </span>
            </div>
            <div v-else class="text-black/50 dark:text-white/50">OP.GG: no data</div>
            <div v-if="card.stats.tencent">
              <b>Tencent</b> · tier {{ card.stats.tencent.tier ?? '-' }} · win
              {{ formatFractionPercent(card.stats.tencent.winRate) }} (#{{
                card.stats.tencent.winRank ?? '-'
              }}) · pick {{ formatFractionPercent(card.stats.tencent.pickRate) }}
              <span v-if="card.stats.tencent.isChampionTopPick" class="text-amber-500">
                ★ top pick for {{ result.championName }}
              </span>
              <span class="text-xs text-black/50 dark:text-white/50">
                (id {{ card.stats.tencent.augmentId }})
              </span>
            </div>
            <div v-else class="text-black/50 dark:text-white/50">Tencent: no data</div>
          </div>
          <div class="text-xs text-black/60 dark:text-white/60">
            <div v-for="candidate in card.candidates" :key="candidate.augmentIds[0]">
              {{ candidate.name }} — {{ candidate.score.toFixed(2) }}
            </div>
          </div>
        </div>
      </div>
    </template>

    <img
      v-if="previewImage"
      :src="previewImage"
      class="max-w-full rounded border border-black/10 dark:border-white/10"
      alt="Captured frame"
    />
  </div>
</template>

<script setup lang="ts">
import { useInstance } from '@renderer-shared/shards'
import { AugmentDetectionRenderer } from '@renderer-shared/shards/augment-detection'
import { useAugmentDetectionStore } from '@renderer-shared/shards/augment-detection/store'
import type { AugmentDetectionResult } from '@shared/types/augment-detection'
import { formatFractionPercent, formatPercent } from '@shared/utils/augment-stats'
import { NButton, NSelect, NSwitch, NTag } from 'naive-ui'
import { computed, ref } from 'vue'

const detection = useInstance(AugmentDetectionRenderer)
const store = useAugmentDetectionStore()

const isCapturing = ref(false)
const captureError = ref<string | null>(null)
const manualResult = ref<AugmentDetectionResult | null>(null)
const previewImage = ref<string | null>(null)

// Show whichever is newer: the live auto-detection or the last manual capture.
const result = computed(() => {
  const live = store.lastResult
  const manual = manualResult.value
  if (!live) return manual
  if (!manual) return live
  return live.capturedAt > manual.capturedAt ? live : manual
})

const languageOptions = [
  { label: 'Auto (by client)', value: 'auto' },
  { label: 'Chinese (chi_sim)', value: 'chi_sim' },
  { label: 'English (eng)', value: 'eng' }
]

const statusType = computed(() => {
  switch (store.status) {
    case 'detected':
      return 'success'
    case 'error':
      return 'error'
    case 'scanning':
      return 'info'
    default:
      return 'default'
  }
})

const handleCaptureNow = async () => {
  isCapturing.value = true
  captureError.value = null
  try {
    const capture = await detection.captureNow()
    manualResult.value = capture.result
    previewImage.value = capture.previewImage
  } catch (error) {
    captureError.value = (error as Error).message
  } finally {
    isCapturing.value = false
  }
}
</script>
