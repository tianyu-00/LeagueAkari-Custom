/** OP.GG tiers up to and including this one are labelled as a top pick. */
export const OPGG_TOP_PICK_MAX_TIER = 1

export function isOpggTopPick(tier: number | null | undefined) {
  return typeof tier === 'number' && tier >= 1 && tier <= OPGG_TOP_PICK_MAX_TIER
}

/** Tencent rates are fractions (0.55 = 55%). */
export function formatFractionPercent(value: number | null | undefined, digits = 1) {
  return value === null || value === undefined ? '-' : `${(value * 100).toFixed(digits)}%`
}

/** OP.GG's pick rate is already a percentage (12 = 12%). */
export function formatPercent(value: number | null | undefined, digits = 1) {
  return value === null || value === undefined ? '-' : `${value.toFixed(digits)}%`
}
