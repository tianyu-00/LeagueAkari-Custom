import type { AugmentDetectionController } from './augment-detection-controller'
import type { AugmentDetectionMainContext } from './context'

export class AugmentDetectionIpcHandlers {
  constructor(
    private readonly _context: AugmentDetectionMainContext,
    private readonly _controller: AugmentDetectionController
  ) {}

  register() {
    const { ipc, namespace } = this._context

    ipc.onCall(namespace, 'captureNow', () => {
      return this._controller.captureNow()
    })
  }
}
