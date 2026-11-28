export type AugmentDetectionStatus = 'disabled' | 'idle' | 'scanning' | 'detected' | 'error'

export type AugmentOcrLanguage = 'auto' | 'chi_sim' | 'eng'

export interface AugmentNameCandidate {
  /** Every augment id sharing this (normalized) name, e.g. one per rarity. */
  augmentIds: number[]
  name: string
  /** 0..1 similarity between the OCR text and the augment name. */
  score: number
}

/** OP.GG per-champion augment stats. OP.GG publishes no winrate for augments. */
export interface AugmentOpggStats {
  tier: number | null
  performanceScore: number | null
  /** Pick rate; 0..1 or a percentage depending on the upstream payload. */
  popularity: number | null
}

/** Tencent (QQ101) global Mayhem augment stats. */
export interface AugmentTencentStats {
  tier: number | null
  winRate: number | null
  pickRate: number | null
  winRank: number | null
  pickRank: number | null
  /** How many augments Tencent ranks, i.e. the denominator of `winRank`. */
  totalAugments: number
  /** Whether Tencent lists this augment among the current champion's best augments. */
  isChampionTopPick: boolean
}

export interface AugmentCardStats {
  opgg: (AugmentOpggStats & { augmentId: number }) | null
  tencent: (AugmentTencentStats & { augmentId: number }) | null
}

export interface AugmentCardDetection {
  /** 0 = left card, 1 = middle, 2 = right */
  index: number
  ocrText: string
  ocrConfidence: number
  match: (AugmentNameCandidate & { exact: boolean }) | null
  candidates: AugmentNameCandidate[]
  /** Null while there is no confident match. */
  stats: AugmentCardStats | null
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
  /** The player's champion, used for the per-champion stats. */
  championId: number | null
  championName: string | null
}

export interface AugmentDetectionDebugCapture {
  result: AugmentDetectionResult
  /** Downscaled JPEG data URL of the captured frame with card regions known to the viewer. */
  previewImage: string
}
