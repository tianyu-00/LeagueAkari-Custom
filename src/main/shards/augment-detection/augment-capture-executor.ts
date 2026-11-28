import { desktopCapturer, screen } from 'electron'

import type { BgraBitmap } from './card-layout'

export interface CapturedFrame extends BgraBitmap {
  /** Full frame as an Electron NativeImage, for cropping and previews. */
  image: Electron.NativeImage
}

/**
 * Grabs the primary display at its physical resolution. Exclusive-fullscreen games can come back
 * black here; the game must run in Borderless mode.
 */
export class AugmentCaptureExecutor {
  async capturePrimaryDisplay(): Promise<CapturedFrame> {
    const display = screen.getPrimaryDisplay()
    const width = Math.round(display.size.width * display.scaleFactor)
    const height = Math.round(display.size.height * display.scaleFactor)

    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width, height }
    })

    const source = sources.find((s) => s.display_id === String(display.id)) ?? sources[0]
    if (!source || source.thumbnail.isEmpty()) {
      throw new Error('Screen capture returned no image')
    }

    const size = source.thumbnail.getSize()
    return {
      image: source.thumbnail,
      data: source.thumbnail.toBitmap(),
      width: size.width,
      height: size.height
    }
  }
}
