import { AUGMENT_DETECTION_MAIN_NAMESPACE, type AugmentDetectionRendererContext } from './context'
import { useAugmentDetectionStore } from './store'

export async function syncAugmentDetectionState(context: AugmentDetectionRendererContext) {
  const store = useAugmentDetectionStore()

  await context.piniaMobxUtils.sync(AUGMENT_DETECTION_MAIN_NAMESPACE, 'settings', store.settings)
  await context.piniaMobxUtils.sync(AUGMENT_DETECTION_MAIN_NAMESPACE, 'state', store)
}
