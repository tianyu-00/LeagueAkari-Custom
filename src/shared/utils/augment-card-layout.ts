/**
 * Geometry of the ARAM Mayhem augment selection screen, shared by the main process (which reads
 * the cards) and the overlay (which draws above them).
 *
 * Measured at 2560x1440 with UI scale 0. The game anchors this screen to the centre and scales it
 * with the vertical resolution, so every value is relative to the screen centre (x) or the top
 * (y) at 1440p and scales with `height / 1440`.
 */
export const AUGMENT_LAYOUT_REFERENCE_HEIGHT = 1440

/** Distance between neighbouring card centres. Cards are always centred on the screen. */
export const AUGMENT_CARD_SPACING = 490

/** Card counts the game is known to offer; 4 happens sometimes (e.g. an extra choice). */
export const AUGMENT_CARD_COUNTS = [4, 3] as const

/** Horizontal offset of each card's centre from the screen centre, for a given card count. */
export function getAugmentCardOffsetsX(count: number) {
  return Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * AUGMENT_CARD_SPACING)
}

/** Top edge of the cards. */
export const AUGMENT_CARD_TOP = 260

export interface AugmentCardAnchor {
  /** Horizontal centre of the card, in the same unit as the given screen size. */
  centerX: number
  /** Top edge of the card. */
  top: number
  /** Multiply 1440p design units by this to get the given screen's units. */
  scale: number
}

export function getAugmentCardAnchors(
  width: number,
  height: number,
  count = 3
): AugmentCardAnchor[] {
  const scale = height / AUGMENT_LAYOUT_REFERENCE_HEIGHT

  return getAugmentCardOffsetsX(count).map((offsetX) => ({
    centerX: width / 2 + offsetX * scale,
    top: AUGMENT_CARD_TOP * scale,
    scale
  }))
}
