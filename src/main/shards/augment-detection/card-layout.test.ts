import { describe, expect, it } from 'vitest'

import { getCardTitleRects, getTitleFingerprints, isAugmentSelectionVisible } from './card-layout'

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
