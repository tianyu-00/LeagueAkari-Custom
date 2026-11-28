import type {
  AugmentDetectionResult,
  AugmentDetectionStatus,
  AugmentOcrLanguage
} from '@shared/types/augment-detection'
import { defineStore } from 'pinia'
import { shallowReactive, shallowRef } from 'vue'

export const useAugmentDetectionStore = defineStore('shard:augment-detection-renderer', () => {
  const settings = shallowReactive({
    enabled: false,
    overlayEnabled: true,
    ocrLanguage: 'auto' as AugmentOcrLanguage
  })

  const status = shallowRef<AugmentDetectionStatus>('disabled')
  const errorMessage = shallowRef<string | null>(null)
  const lastResult = shallowRef<AugmentDetectionResult | null>(null)
  const overlayVisible = shallowRef(false)

  return {
    settings,

    status,
    errorMessage,
    lastResult,
    overlayVisible
  }
})
