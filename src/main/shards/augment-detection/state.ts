import type {
  AugmentDetectionResult,
  AugmentDetectionStatus,
  AugmentOcrLanguage
} from '@shared/types/augment-detection'
import { makeAutoObservable, observableRef } from 'mobx'

export class AugmentDetectionSettings {
  enabled: boolean = false
  /** Draw the stats panels over the game; detection itself is controlled by `enabled`. */
  overlayEnabled: boolean = true
  ocrLanguage: AugmentOcrLanguage = 'auto'

  setEnabled(enabled: boolean) {
    this.enabled = enabled
  }

  setOverlayEnabled(overlayEnabled: boolean) {
    this.overlayEnabled = overlayEnabled
  }

  setOcrLanguage(language: AugmentOcrLanguage) {
    this.ocrLanguage = language
  }

  constructor() {
    makeAutoObservable(this)
  }
}

export class AugmentDetectionState {
  status: AugmentDetectionStatus = 'disabled'
  errorMessage: string | null = null
  lastResult: AugmentDetectionResult | null = null
  /** Whether the selection screen is up and the overlay should be on screen. */
  overlayVisible: boolean = false

  setStatus(status: AugmentDetectionStatus, errorMessage: string | null = null) {
    this.status = status
    this.errorMessage = errorMessage
  }

  setOverlayVisible(overlayVisible: boolean) {
    this.overlayVisible = overlayVisible
  }

  setLastResult(result: AugmentDetectionResult | null) {
    this.lastResult = result
  }

  constructor() {
    makeAutoObservable(this, { lastResult: observableRef })
  }
}
