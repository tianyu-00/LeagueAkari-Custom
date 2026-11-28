/**
 * Geometry of the ARAM Mayhem augment selection screen.
 *
 * Measured at 2560x1440 with UI scale 0; every coordinate is relative to the screen centre (x)
 * or the screen top (y) at 1440p and scales with `height / 1440`, because the game anchors this
 * overlay to the centre and scales it with the vertical resolution.
 */
const REFERENCE_HEIGHT = 1440

const CARD_CENTER_OFFSETS_X = [-490, 0, 490]
const TITLE_HALF_WIDTH = 170
const TITLE_TOP = 565
const TITLE_HEIGHT = 55

/** Points inside the empty lower body of each card (below the description text). */
const PROBE_OFFSETS_X = [-120, 0, 120]
const PROBE_Y = [800, 820, 840, 860]

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface BgraBitmap {
  data: Buffer | Uint8Array
  width: number
  height: number
}

export function getCardTitleRects(width: number, height: number): Rect[] {
  const scale = height / REFERENCE_HEIGHT

  return CARD_CENTER_OFFSETS_X.map((offsetX) => {
    const centerX = width / 2 + offsetX * scale
    return {
      x: Math.round(centerX - TITLE_HALF_WIDTH * scale),
      y: Math.round(TITLE_TOP * scale),
      width: Math.round(TITLE_HALF_WIDTH * 2 * scale),
      height: Math.round(TITLE_HEIGHT * scale)
    }
  })
}

// The card body is a distinctive near-black teal, e.g. rgb(2, 19, 22). Requiring red to be almost
// absent and green/blue to sit slightly above it rejects the neutral dark gray of ordinary game
// dialogs (e.g. the options menu, rgb(22, 32, 33)) that occupy the same screen area.
function isCardBodyColor(red: number, green: number, blue: number) {
  return (
    red <= 8 &&
    green >= 12 &&
    green <= 30 &&
    blue >= 12 &&
    blue <= 30 &&
    green - red >= 8 &&
    blue - red >= 8
  )
}

/**
 * Cheap check (a handful of pixel reads) of whether the three-card selection frame is on screen,
 * so the expensive OCR only runs when there is something to read.
 */
export function isAugmentSelectionVisible({ data, width, height }: BgraBitmap) {
  const scale = height / REFERENCE_HEIGHT
  let cardsMatching = 0

  for (const offsetX of CARD_CENTER_OFFSETS_X) {
    const centerX = width / 2 + offsetX * scale
    let hits = 0
    let total = 0

    for (const probeX of PROBE_OFFSETS_X) {
      for (const probeY of PROBE_Y) {
        const x = Math.round(centerX + probeX * scale)
        const y = Math.round(probeY * scale)
        total += 1

        if (x < 0 || x >= width || y < 0 || y >= height) {
          continue
        }

        const offset = (y * width + x) * 4
        // BGRA
        if (isCardBodyColor(data[offset + 2], data[offset + 1], data[offset])) {
          hits += 1
        }
      }
    }

    if (hits / total >= 0.65) {
      cardsMatching += 1
    }
  }

  return cardsMatching >= 2
}
