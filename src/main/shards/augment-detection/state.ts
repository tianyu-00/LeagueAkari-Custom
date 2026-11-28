import type {
  AugmentDetectionResult,
  AugmentDetectionStatus,
  AugmentOcrLanguage
} from '@shared/types/augment-detection'
import { makeAutoObservable, observableRef } from 'mobx'

export class AugmentDetectionSettings {
  enabled: boolean = false
  ocrLanguage: AugmentOcrLanguage = 'auto'

  setEnabled(enabled: boolean) {
    this.enabled = enabled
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

  setStatus(status: AugmentDetectionStatus, errorMessage: string | null = null) {
    this.status = status
    this.errorMessage = errorMessage
  }

  setLastResult(result: AugmentDetectionResult | null) {
    this.lastResult = result
  }

  constructor() {
    makeAutoObservable(this, { lastResult: observableRef })
  }
}
