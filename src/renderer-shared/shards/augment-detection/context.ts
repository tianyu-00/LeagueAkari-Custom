import type { AkariIpcRenderer } from '../ipc'
import type { PiniaMobxUtilsRenderer } from '../pinia-mobx-utils'
import type { SettingUtilsRenderer } from '../setting-utils'

export const AUGMENT_DETECTION_MAIN_NAMESPACE = 'augment-detection-main'
export const AUGMENT_DETECTION_RENDERER_NAMESPACE = 'augment-detection-renderer'

export interface AugmentDetectionRendererContext {
  ipc: AkariIpcRenderer
  piniaMobxUtils: PiniaMobxUtilsRenderer
  settingUtils: SettingUtilsRenderer
}
