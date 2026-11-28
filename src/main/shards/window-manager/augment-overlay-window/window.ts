import icon from '@resources/LA_ICON.ico?asset&asarUnpack'
import { screen } from 'electron'
import { z } from 'zod'

import { BaseAkariWindow } from '../base-akari-window'
import type { WindowManagerMainContext } from '../context'
import { AugmentOverlayWindowSettings, AugmentOverlayWindowState } from './state'

/**
 * Transparent, click-through window covering the primary display. The augment overlay draws its
 * stats panels in it; it never takes focus or mouse input from the game.
 */
export class AkariAugmentOverlayWindow extends BaseAkariWindow<
  AugmentOverlayWindowState,
  AugmentOverlayWindowSettings
> {
  static readonly NAMESPACE_SUFFIX = 'augment-overlay-window'
  static readonly HTML_ENTRY = 'augment-overlay-window.html'
  static readonly TITLE = 'Akari Augment Overlay'
  static readonly BASE_WIDTH = 1280
  static readonly BASE_HEIGHT = 720

  private _wantVisible = false

  constructor(_context: WindowManagerMainContext) {
    const state = new AugmentOverlayWindowState()
    const settings = new AugmentOverlayWindowSettings()

    super(_context, AkariAugmentOverlayWindow.NAMESPACE_SUFFIX, state, settings, {
      baseWidth: AkariAugmentOverlayWindow.BASE_WIDTH,
      baseHeight: AkariAugmentOverlayWindow.BASE_HEIGHT,
      minWidth: 100,
      minHeight: 100,
      htmlEntry: AkariAugmentOverlayWindow.HTML_ENTRY,
      rememberPosition: false,
      rememberSize: false,
      repositionWindowIfInvisible: false,
      settingSchema: {
        pinned: {
          default: settings.pinned,
          schema: z.boolean(),
          transform: () => true
        }
      },
      browserWindowOptions: {
        title: AkariAugmentOverlayWindow.TITLE,
        icon: icon,
        show: false,
        frame: false,
        resizable: false,
        focusable: false,
        maximizable: false,
        minimizable: false,
        fullscreenable: false,
        transparent: true,
        hasShadow: false,
        thickFrame: false,
        roundedCorners: false,
        skipTaskbar: true,
        alwaysOnTop: true,
        autoHideMenuBar: true,
        backgroundColor: '#00000000',
        webPreferences: {
          backgroundThrottling: true
        }
      }
    })
  }

  /** Requests the overlay to be on screen; applied as soon as the window is ready. */
  setOverlayVisible(visible: boolean) {
    this._wantVisible = visible
    this._applyVisibility()
  }

  private _applyVisibility() {
    if (!this._window || this._window.isDestroyed() || !this.state.ready) {
      return
    }

    if (this._wantVisible) {
      this._applyOverlayBehavior()
      this.show(true)
    } else {
      this.hide()
    }
  }

  private _applyOverlayBehavior() {
    if (!this._window || this._window.isDestroyed()) {
      return
    }

    // The capture and the overlay both use the primary display.
    this._window.setBounds(screen.getPrimaryDisplay().bounds)
    this._window.setSkipTaskbar(true)
    this._window.setAlwaysOnTop(true, 'screen-saver', 1)
    // No `forward`: the overlay never needs mouse input, and forwarding installs a mouse hook.
    this._window.setIgnoreMouseEvents(true)
  }

  override async onInit() {
    await super.onInit()

    this._mobxUtils.reaction(
      () => this.state.ready,
      (ready) => {
        if (!ready) {
          return
        }

        // A new BrowserWindow is created after every enable/disable; listeners die with it.
        this._window?.on('show', () => this._applyOverlayBehavior())
        this._applyVisibility()
      }
    )
  }
}
