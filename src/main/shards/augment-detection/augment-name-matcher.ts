import type { AugmentNameCandidate } from '@shared/types/augment-detection'

export interface AugmentCatalogEntry {
  id: number
  name: string
}

export interface AugmentNameIndex {
  entries: { normalized: string; name: string; augmentIds: number[] }[]
}

const CJK_PATTERN = /[\u3400-\u9fff]/u

/**
 * The client's augment names are in the client's language, which is what the card titles are
 * rendered in too. Detect Chinese from the names instead of the account region, since Chinese
 * clients also exist outside the Tencent region.
 */
export function inferOcrLanguageFromNames(names: string[]): 'chi_sim' | 'eng' {
  const sample = names.filter(Boolean).slice(0, 100)
  if (sample.length === 0) {
    return 'eng'
  }

  const cjkCount = sample.filter((name) => CJK_PATTERN.test(name)).length
  return cjkCount / sample.length > 0.5 ? 'chi_sim' : 'eng'
}

const MIN_ACCEPT_SCORE = 0.5
const MIN_ACCEPT_MARGIN = 0.2

/** Lower-cases and drops whitespace/punctuation (incl. full-width forms) that OCR drops or alters. */
export function normalizeAugmentName(text: string) {
  return (
    text
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\s\p{P}\p{S}]/gu, '')
      // glyphs the OCR model routinely confuses (rare 呜 is read as the common 鸣)
      .replace(/呜/g, '鸣')
  )
}

export function buildAugmentNameIndex(catalog: AugmentCatalogEntry[]): AugmentNameIndex {
  const byName = new Map<string, { normalized: string; name: string; augmentIds: number[] }>()

  for (const { id, name } of catalog) {
    const normalized = normalizeAugmentName(name)
    if (!normalized) {
      continue
    }

    const existing = byName.get(normalized)
    if (existing) {
      existing.augmentIds.push(id)
    } else {
      byName.set(normalized, { normalized, name, augmentIds: [id] })
    }
  }

  return { entries: [...byName.values()] }
}

function editDistance(a: string, b: string) {
  const left = [...a]
  const right = [...b]
  let previous = Array.from({ length: right.length + 1 }, (_, i) => i)

  for (let i = 1; i <= left.length; i += 1) {
    const current = [i]
    for (let j = 1; j <= right.length; j += 1) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost)
    }
    previous = current
  }

  return previous[right.length]
}

function similarity(a: string, b: string) {
  const length = Math.max([...a].length, [...b].length)
  return length === 0 ? 0 : 1 - editDistance(a, b) / length
}

export interface AugmentNameMatch {
  match: (AugmentNameCandidate & { exact: boolean }) | null
  candidates: AugmentNameCandidate[]
}

/**
 * Matches OCR text against the augment names of the client's language. An exact (normalized)
 * match wins outright; otherwise the best fuzzy candidate is accepted only if it is both similar
 * enough and clearly ahead of the runner-up, so a short title with one misread character does not
 * silently resolve to the wrong augment.
 */
export function matchAugmentName(ocrText: string, index: AugmentNameIndex): AugmentNameMatch {
  const normalizedText = normalizeAugmentName(ocrText)
  if (!normalizedText) {
    return { match: null, candidates: [] }
  }

  const candidates = index.entries
    .map((entry) => ({
      augmentIds: entry.augmentIds,
      name: entry.name,
      score: entry.normalized === normalizedText ? 1 : similarity(normalizedText, entry.normalized)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)

  const [best, runnerUp] = candidates
  if (!best) {
    return { match: null, candidates }
  }

  if (best.score === 1) {
    return { match: { ...best, exact: true }, candidates }
  }

  if (best.score >= MIN_ACCEPT_SCORE && best.score - (runnerUp?.score ?? 0) >= MIN_ACCEPT_MARGIN) {
    return { match: { ...best, exact: false }, candidates }
  }

  return { match: null, candidates }
}
