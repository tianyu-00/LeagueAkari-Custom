import { compareShallow } from 'mobx'

import type { AugmentDetectionMainContext } from './context'

/** Keeps the click-through overlay window alive while enabled and shown only on the pick screen. */
export class AugmentOverlayController {
  constructor(private readonly _context: AugmentDetectionMainContext) {}

  watch() {
    const { mobxUtils, settings, state, windowManager } = this._context
    const overlayWindow = windowManager.augmentOverlayWindow

    mobxUtils.reaction(
      () =>
        [
          settings.enabled && settings.overlayEnabled,
          windowManager.state.isManagerFinishedInit
        ] as const,
      ([wanted, finishedInit]) => {
        if (!finishedInit) {
          return
        }

        if (wanted) {
          overlayWindow.createWindow()
        } else {
          overlayWindow.close(true)
        }
      },
      { equals: compareShallow, fireImmediately: true }
    )

    mobxUtils.reaction(
      () => state.overlayVisible && settings.enabled && settings.overlayEnabled,
      (visible) => overlayWindow.setOverlayVisible(visible),
      { fireImmediately: true }
    )
  }
}
