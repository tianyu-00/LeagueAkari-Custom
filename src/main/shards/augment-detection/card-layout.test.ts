import { getAugmentCardOffsetsX } from '@shared/utils/augment-card-layout'
import { describe, expect, it } from 'vitest'

import {
  detectAugmentCardCount,
  getCardTitleRects,
  getTitleFingerprints,
  isAugmentSelectionVisible
} from './card-layout'

function makeFrame(width: number, height: number, rgb: [number, number, number]) {
  const data = Buffer.alloc(width * height * 4)
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = rgb[2]
    data[i * 4 + 1] = rgb[1]
    data[i * 4 + 2] = rgb[0]
    data[i * 4 + 3] = 255
  }
  return { data, width, height }
}

describe('isAugmentSelectionVisible', () => {
  it('recognises the dark teal card body at 1440p', () => {
    expect(isAugmentSelectionVisible(makeFrame(2560, 1440, [2, 19, 22]))).toBe(true)
  })

  it('recognises it at a different resolution', () => {
    expect(isAugmentSelectionVisible(makeFrame(1920, 1080, [2, 19, 22]))).toBe(true)
  })

  it('rejects the neutral dark gray of ordinary game dialogs', () => {
    expect(isAugmentSelectionVisible(makeFrame(2560, 1440, [22, 32, 33]))).toBe(false)
  })

  it('rejects a bright frame', () => {
    expect(isAugmentSelectionVisible(makeFrame(2560, 1440, [200, 200, 200]))).toBe(false)
  })
})

describe('getCardTitleRects', () => {
  it('places three equally spaced title regions around the screen centre', () => {
    const rects = getCardTitleRects(2560, 1440)

    expect(rects).toEqual([
      { x: 620, y: 565, width: 340, height: 55 },
      { x: 1110, y: 565, width: 340, height: 55 },
      { x: 1600, y: 565, width: 340, height: 55 }
    ])
  })

  it('scales with the vertical resolution', () => {
    const [, middle] = getCardTitleRects(1920, 1080)

    expect(middle).toEqual({ x: 833, y: 424, width: 255, height: 41 })
  })
})

describe('getTitleFingerprints', () => {
  it('is stable for identical frames and changes when a title region changes', () => {
    const frame = makeFrame(640, 360, [2, 19, 22])
    const same = makeFrame(640, 360, [2, 19, 22])
    const changed = makeFrame(640, 360, [2, 19, 22])
    // paint light "text" pixels inside the middle card's title region
    const middle = getCardTitleRects(640, 360)[1]
    for (let y = middle.y + 4; y < middle.y + 10; y += 1) {
      for (let x = middle.x + 10; x < middle.x + 40; x += 1) {
        const offset = (y * 640 + x) * 4
        changed.data[offset] = changed.data[offset + 1] = changed.data[offset + 2] = 240
      }
    }

    const before = getTitleFingerprints(frame)
    expect(getTitleFingerprints(same)).toEqual(before)

    const after = getTitleFingerprints(changed)
    expect(after[0]).toBe(before[0])
    expect(after[1]).not.toBe(before[1])
    expect(after[2]).toBe(before[2])
  })
})

/** A bright frame with the dark card body painted only inside the given cards' lower area. */
function makeCardsFrame(cardCount: number, paintedCardIndexes = [...Array(cardCount).keys()]) {
  const width = 2560
  const height = 1440
  const frame = makeFrame(width, height, [200, 200, 200])

  for (const index of paintedCardIndexes) {
    const centerX = width / 2 + getAugmentCardOffsetsX(cardCount)[index]
    for (let y = 780; y < 880; y += 1) {
      for (let x = centerX - 200; x < centerX + 200; x += 1) {
        const offset = (y * width + x) * 4
        frame.data[offset] = 22
        frame.data[offset + 1] = 19
        frame.data[offset + 2] = 2
      }
    }
  }

  return frame
}

describe('detectAugmentCardCount', () => {
  it('tells a 3-card screen from a 4-card screen', () => {
    expect(detectAugmentCardCount(makeCardsFrame(3))).toBe(3)
    expect(detectAugmentCardCount(makeCardsFrame(4))).toBe(4)
  })

  it('still recognises a 4-card screen when one card is hidden by a glow', () => {
    expect(detectAugmentCardCount(makeCardsFrame(4, [0, 1, 3]))).toBe(4)
  })

  it('does not mistake a 3-card screen for a 4-card one', () => {
    // the two middle cards of a 4-card layout overlap the outer gaps of a 3-card layout
    expect(detectAugmentCardCount(makeCardsFrame(3, [0, 2]))).toBe(3)
  })

  it('finds nothing on a screen without cards', () => {
    expect(detectAugmentCardCount(makeFrame(2560, 1440, [200, 200, 200]))).toBeNull()
  })
})

describe('getCardTitleRects for four cards', () => {
  it('centres four title regions on the screen with the same spacing', () => {
    expect(getCardTitleRects(2560, 1440, 4).map((rect) => rect.x + rect.width / 2)).toEqual([
      545, 1035, 1525, 2015
    ])
  })
})
