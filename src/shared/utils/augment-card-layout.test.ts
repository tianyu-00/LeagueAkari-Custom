import { describe, expect, it } from 'vitest'

import { getAugmentCardAnchors } from './augment-card-layout'
import { isOpggTopPick } from './augment-stats'

describe('getAugmentCardAnchors', () => {
  it('centres three cards around the screen centre at 1440p', () => {
    expect(getAugmentCardAnchors(2560, 1440).map((anchor) => anchor.centerX)).toEqual([
      790, 1280, 1770
    ])
  })

  it('centres four cards with the same spacing', () => {
    expect(getAugmentCardAnchors(2560, 1440, 4).map((anchor) => anchor.centerX)).toEqual([
      545, 1035, 1525, 2015
    ])
  })

  it('scales the card position with the vertical resolution', () => {
    const [left, , right] = getAugmentCardAnchors(1920, 1080)

    expect(left).toMatchObject({ centerX: 592.5, top: 195, scale: 0.75 })
    expect(right.centerX).toBe(1327.5)
  })
})

describe('isOpggTopPick', () => {
  it('only labels the top tier', () => {
    expect(isOpggTopPick(1)).toBe(true)
    expect(isOpggTopPick(2)).toBe(false)
    expect(isOpggTopPick(null)).toBe(false)
  })
})
