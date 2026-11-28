import type { BgraBitmap } from './card-layout'

/**
 * Turns an upscaled BGRA title strip (light text on a dark card) into the dark-on-light,
 * contrast-stretched BGRA image Tesseract reads best. Also returns a cheap fingerprint so
 * unchanged cards are not re-recognised.
 */
export function preprocessTitleStrip({ data, width, height }: BgraBitmap) {
  const pixelCount = width * height
  const grey = new Uint8Array(pixelCount)
  let min = 255
  let max = 0

  for (let i = 0; i < pixelCount; i += 1) {
    const offset = i * 4
    const value = Math.round(
      0.114 * data[offset] + 0.587 * data[offset + 1] + 0.299 * data[offset + 2]
    )
    grey[i] = value
    if (value < min) min = value
    if (value > max) max = value
  }

  const range = Math.max(1, max - min)
  const output = Buffer.alloc(pixelCount * 4)
  let fingerprint = 0

  for (let i = 0; i < pixelCount; i += 1) {
    const stretched = Math.round(((grey[i] - min) / range) * 255)
    const inverted = 255 - stretched
    const offset = i * 4
    output[offset] = inverted
    output[offset + 1] = inverted
    output[offset + 2] = inverted
    output[offset + 3] = 255

    // coarse FNV-style hash over a sparse sample, quantised so capture noise doesn't change it
    if (i % 7 === 0) {
      fingerprint = Math.imul(fingerprint ^ (inverted >> 5), 16777619) >>> 0
    }
  }

  return { bitmap: output, fingerprint, hasText: max - min >= 60 }
}
