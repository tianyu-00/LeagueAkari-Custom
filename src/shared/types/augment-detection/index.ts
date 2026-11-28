export type AugmentDetectionStatus = 'disabled' | 'idle' | 'scanning' | 'detected' | 'error'

export type AugmentOcrLanguage = 'auto' | 'chi_sim' | 'eng'

export interface AugmentNameCandidate {
  /** Every augment id sharing this (normalized) name, e.g. one per rarity. */
  augmentIds: number[]
  name: string
  /** 0..1 similarity between the OCR text and the augment name. */
  score: number
}

export interface AugmentCardDetection {
  /** 0 = left card, 1 = middle, 2 = right */
  index: number
  ocrText: string
  ocrConfidence: number
  match: (AugmentNameCandidate & { exact: boolean }) | null
  candidates: AugmentNameCandidate[]
  /** PNG data URL of the preprocessed title strip fed to OCR (debug). */
  titleImage: string
}

export interface AugmentDetectionResult {
  capturedAt: number
  screenWidth: number
  screenHeight: number
  /** Whether the three-card augment selection frame was recognised. */
  selectionVisible: boolean
  cards: AugmentCardDetection[]
  durationMs: number
  ocrLanguage: Exclude<AugmentOcrLanguage, 'auto'>
}

export interface AugmentDetectionDebugCapture {
  result: AugmentDetectionResult
  /** Downscaled JPEG data URL of the captured frame with card regions known to the viewer. */
  previewImage: string
}
