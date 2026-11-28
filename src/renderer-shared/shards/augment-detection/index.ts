import { Dep, IAkariShardInitDispose, Shard } from '@shared/akari-shard'
import type {
  AugmentDetectionDebugCapture,
  AugmentOcrLanguage
} from '@shared/types/augment-detection'

import { AkariIpcRenderer } from '../ipc'
import { PiniaMobxUtilsRenderer } from '../pinia-mobx-utils'
import { SettingUtilsRenderer } from '../setting-utils'
import {
  AUGMENT_DETECTION_MAIN_NAMESPACE,
  AUGMENT_DETECTION_RENDERER_NAMESPACE,
  type AugmentDetectionRendererContext
} from './context'
import { syncAugmentDetectionState } from './state-sync'

@Shard(AugmentDetectionRenderer.id)
export class AugmentDetectionRenderer implements IAkariShardInitDispose {
  static id = AUGMENT_DETECTION_RENDERER_NAMESPACE

  private readonly _context: AugmentDetectionRendererContext

  constructor(
    @Dep(AkariIpcRenderer) ipc: AkariIpcRenderer,
    @Dep(PiniaMobxUtilsRenderer) piniaMobxUtils: PiniaMobxUtilsRenderer,
    @Dep(SettingUtilsRenderer) settingUtils: SettingUtilsRenderer
  ) {
    this._context = { ipc, piniaMobxUtils, settingUtils }
  }

  async onInit() {
    await syncAugmentDetectionState(this._context)
  }

  setEnabled(value: boolean) {
    return this._context.settingUtils.set(AUGMENT_DETECTION_MAIN_NAMESPACE, 'enabled', value)
  }

  setOverlayEnabled(value: boolean) {
    return this._context.settingUtils.set(AUGMENT_DETECTION_MAIN_NAMESPACE, 'overlayEnabled', value)
  }

  setOcrLanguage(value: AugmentOcrLanguage) {
    return this._context.settingUtils.set(AUGMENT_DETECTION_MAIN_NAMESPACE, 'ocrLanguage', value)
  }

  captureNow() {
    return this._context.ipc.call(
      AUGMENT_DETECTION_MAIN_NAMESPACE,
      'captureNow'
    ) as Promise<AugmentDetectionDebugCapture>
  }
}
