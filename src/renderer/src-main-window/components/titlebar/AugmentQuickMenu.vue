<template>
  <div class="flex w-72 flex-col gap-3">
    <div class="font-bold text-black/80 dark:text-white/80">
      {{ t('titlebar.actions.augmentQuickMenu.title') }}
    </div>

    <div class="flex items-center justify-between gap-3 text-sm">
      <span>{{ t('titlebar.actions.augmentQuickMenu.enabled') }}</span>
      <NSwitch
        size="small"
        :value="store.settings.enabled"
        @update:value="detection.setEnabled($event)"
      />
    </div>

    <div class="flex items-center justify-between gap-3 text-sm">
      <span>{{ t('titlebar.actions.augmentQuickMenu.overlay') }}</span>
      <NSwitch
        size="small"
        :value="store.settings.overlayEnabled"
        @update:value="detection.setOverlayEnabled($event)"
      />
    </div>

    <div class="flex items-center justify-between gap-3 text-sm">
      <span>{{ t('titlebar.actions.augmentQuickMenu.language') }}</span>
      <NSelect
        class="w-36"
        size="tiny"
        :value="store.settings.ocrLanguage"
        :options="languageOptions"
        @update:value="detection.setOcrLanguage($event)"
      />
    </div>

    <div class="flex items-center justify-between gap-3 text-sm">
      <NTag size="small" :type="statusType">
        {{ t(`titlebar.actions.augmentQuickMenu.status.${store.status}`) }}
      </NTag>
      <NButton size="small" type="primary" :loading="isCapturing" @click="handleCaptureNow">
        {{ t('titlebar.actions.augmentQuickMenu.captureNow') }}
      </NButton>
    </div>

    <div v-if="captureSummary" class="text-xs text-black/60 dark:text-white/60">
      {{ captureSummary }}
    </div>
    <div v-if="captureError || store.errorMessage" class="text-xs text-red-500">
      {{ captureError ?? store.errorMessage }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { useInstance } from '@renderer-shared/shards'
import { AugmentDetectionRenderer } from '@renderer-shared/shards/augment-detection'
import { useAugmentDetectionStore } from '@renderer-shared/shards/augment-detection/store'
import { useTranslation } from 'i18next-vue'
import { NButton, NSelect, NSwitch, NTag } from 'naive-ui'
import { computed, ref } from 'vue'

const { t } = useTranslation()

const detection = useInstance(AugmentDetectionRenderer)
const store = useAugmentDetectionStore()

const languageOptions = computed(() => [
  { label: t('titlebar.actions.augmentQuickMenu.languages.auto'), value: 'auto' },
  { label: t('titlebar.actions.augmentQuickMenu.languages.chi_sim'), value: 'chi_sim' },
  { label: t('titlebar.actions.augmentQuickMenu.languages.eng'), value: 'eng' }
])

const statusType = computed(() => {
  switch (store.status) {
    case 'detected':
      return 'success'
    case 'scanning':
      return 'info'
    case 'error':
      return 'error'
    default:
      return 'default'
  }
})

const isCapturing = ref(false)
const captureError = ref<string | null>(null)
const captureSummary = ref<string | null>(null)

const handleCaptureNow = async () => {
  isCapturing.value = true
  captureError.value = null
  try {
    const { result } = await detection.captureNow()
    const names = result.cards.map((card) => card.match?.name ?? card.ocrText ?? '?').join(' / ')
    captureSummary.value = names
  } catch (error) {
    captureError.value = (error as Error).message
  } finally {
    isCapturing.value = false
  }
}
</script>
