import type { ChampionDataMain } from '../champion-data'
import type { AkariIpcMain } from '../ipc'
import type { LeagueClientMain } from '../league-client'
import type { AkariLogger } from '../logger-factory'
import type { MobxUtilsMain } from '../mobx-utils'
import type { SetterSettingService } from '../setting-factory/setter-setting-service'
import type { WindowManagerMain } from '../window-manager'
import type { AugmentDetectionSettings, AugmentDetectionState } from './state'

export const AUGMENT_DETECTION_MAIN_NAMESPACE = 'augment-detection-main'

/** How often the screen is probed (with a small frame) for the selection screen while a game is in progress. */
export const AUGMENT_DETECTION_POLL_INTERVAL = 2000

export interface AugmentDetectionMainContext {
  namespace: string
  championData: ChampionDataMain
  leagueClient: LeagueClientMain
  logger: AkariLogger
  ipc: AkariIpcMain
  mobxUtils: MobxUtilsMain
  windowManager: WindowManagerMain
  settings: AugmentDetectionSettings
  settingService: SetterSettingService<AugmentDetectionSettings>
  state: AugmentDetectionState
}
