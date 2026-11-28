import { describe, expect, it } from 'vitest'

import {
  buildAugmentNameIndex,
  inferOcrLanguageFromNames,
  matchAugmentName
} from './augment-name-matcher'

const index = buildAugmentNameIndex([
  { id: 1, name: '超坚定风采' },
  { id: 2, name: '弹球' },
  { id: 3, name: '鞭挞' },
  { id: 4, name: '力量' },
  { id: 5, name: '重型' },
  { id: 6, name: '炼狱龙魂' },
  { id: 7, name: '海克斯科技龙魂' },
  { id: 8, name: '质变：黄金阶' },
  { id: 9, name: '质变：黄金阶' },
  { id: 10, name: '喂呜喂呜' }
])

describe('matchAugmentName', () => {
  it('matches exactly, ignoring whitespace and punctuation differences from OCR', () => {
    const { match } = matchAugmentName('质变:黄金阶 ', index)

    expect(match).toMatchObject({ exact: true, name: '质变：黄金阶' })
  })

  it('returns every augment id that shares a name', () => {
    const { match } = matchAugmentName('质变：黄金阶', index)

    expect(match?.augmentIds).toEqual([8, 9])
  })

  it('recovers a title with one misread character when it is clearly the best candidate', () => {
    const { match } = matchAugmentName('超坚定风米', index)

    expect(match).toMatchObject({ exact: false, augmentIds: [1] })
  })

  it('does not guess when a misread short title is ambiguous between augments', () => {
    // one char wrong in a 2-char title: equally close to 力量 and 重型 is not a safe pick
    const { match } = matchAugmentName('力型', index)

    expect(match).toBeNull()
  })

  it('matches 喂呜喂呜 even though the OCR model reads the rare 呜 as 鸣', () => {
    expect(matchAugmentName('喂鸣喂鸣', index).match).toMatchObject({ augmentIds: [10] })
  })

  it('does not match unrelated or empty text', () => {
    expect(matchAugmentName('', index).match).toBeNull()
    expect(matchAugmentName('hello', index).match).toBeNull()
  })

  it('does not mistake one dragon soul for the other', () => {
    expect(matchAugmentName('炼狱龙魂', index).match?.augmentIds).toEqual([6])
    expect(matchAugmentName('海克斯科技龙魂', index).match?.augmentIds).toEqual([7])
  })
})

describe('inferOcrLanguageFromNames', () => {
  it('picks Chinese for a Chinese augment catalog regardless of region', () => {
    expect(inferOcrLanguageFromNames(['加速巫术', '尖端发明家', 'Q 强化'])).toBe('chi_sim')
  })

  it('picks English for an English catalog', () => {
    expect(inferOcrLanguageFromNames(['Quest: Steel Your Heart', 'Firebrand', 'Dive Bomber'])).toBe(
      'eng'
    )
  })

  it('falls back to English when the catalog is not loaded yet', () => {
    expect(inferOcrLanguageFromNames([])).toBe('eng')
  })
})
