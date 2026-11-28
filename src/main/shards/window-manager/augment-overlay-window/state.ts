import { Rectangle } from 'electron'
import { makeAutoObservable } from 'mobx'

export class AugmentOverlayWindowSettings {
  pinned: boolean = true

  opacity: number = 1

  setPinned(pinned: boolean) {
    this.pinned = pinned
  }

  setOpacity(opacity: number) {
    this.opacity = opacity
  }

  constructor() {
    makeAutoObservable(this)
  }
}

export class AugmentOverlayWindowState {
  status: 'normal' | 'maximized' | 'minimized' = 'normal'

  focus: 'focused' | 'blurred' = 'blurred'

  ready: boolean = false

  show: boolean = false

  trackedBounds: Rectangle | null = null

  setStatus(status: 'normal' | 'maximized' | 'minimized') {
    this.status = status
  }

  setReady(ready: boolean) {
    this.ready = ready
  }

  setShow(show: boolean) {
    this.show = show
  }

  constructor() {
    makeAutoObservable(this)
  }
}
