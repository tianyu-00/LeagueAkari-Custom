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
  /**
   * @param maxWidth Capture at a reduced size. Copying a full-resolution frame every poll stalls
   * the game, so the cheap "is the selection screen up" probe uses a small frame.
   */
  async capturePrimaryDisplay({ maxWidth }: { maxWidth?: number } = {}): Promise<CapturedFrame> {
    const display = screen.getPrimaryDisplay()
    const fullWidth = Math.round(display.size.width * display.scaleFactor)
    const fullHeight = Math.round(display.size.height * display.scaleFactor)
    const width = maxWidth ? Math.min(maxWidth, fullWidth) : fullWidth
    const height = Math.round((fullHeight * width) / fullWidth)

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
