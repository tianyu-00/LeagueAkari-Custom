import type { BgraBitmap } from './card-layout'

/**
 * Turns an upscaled BGRA title strip (light text on a dark card) into the dark-on-light,
 * contrast-stretched BGRA image Tesseract reads best.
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

  for (let i = 0; i < pixelCount; i += 1) {
    const stretched = Math.round(((grey[i] - min) / range) * 255)
    const inverted = 255 - stretched
    const offset = i * 4
    output[offset] = inverted
    output[offset + 1] = inverted
    output[offset + 2] = inverted
    output[offset + 3] = 255
  }

  return { bitmap: output, hasText: max - min >= 60 }
}
