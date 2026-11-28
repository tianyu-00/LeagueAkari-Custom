import { IAkariShardInitDispose, Shard } from '@shared/akari-shard'
import { z } from 'zod'

import { ChampionDataMain } from '../champion-data'
import { AkariIpcMain } from '../ipc'
import { LeagueClientMain } from '../league-client'
import { AkariLogger, LoggerFactoryMain } from '../logger-factory'
import { MobxUtilsMain } from '../mobx-utils'
import { SettingFactoryMain } from '../setting-factory'
import { SetterSettingService } from '../setting-factory/setter-setting-service'
import { WindowManagerMain } from '../window-manager'
import { AugmentDetectionController } from './augment-detection-controller'
import { AugmentOverlayController } from './augment-overlay-controller'
import { AUGMENT_DETECTION_MAIN_NAMESPACE, type AugmentDetectionMainContext } from './context'
import { AugmentDetectionIpcHandlers } from './ipc-handlers'
import { AugmentDetectionSettings, AugmentDetectionState } from './state'

@Shard(AugmentDetectionMain.id)
export class AugmentDetectionMain implements IAkariShardInitDispose {
  static id = AUGMENT_DETECTION_MAIN_NAMESPACE

  public readonly settings = new AugmentDetectionSettings()
  public readonly state = new AugmentDetectionState()

  private readonly _logger: AkariLogger
  private readonly _settingService: SetterSettingService<AugmentDetectionSettings>
  private readonly _context: AugmentDetectionMainContext
  private readonly _controller: AugmentDetectionController
  private readonly _overlayController: AugmentOverlayController
  private readonly _ipcHandlers: AugmentDetectionIpcHandlers

  constructor(
    private readonly _championData: ChampionDataMain,
    private readonly _leagueClient: LeagueClientMain,
    private readonly _ipc: AkariIpcMain,
    private readonly _mobxUtils: MobxUtilsMain,
    private readonly _windowManager: WindowManagerMain,
    _loggerFactory: LoggerFactoryMain,
    _settingFactory: SettingFactoryMain
  ) {
    this._logger = _loggerFactory.create(AugmentDetectionMain.id)
    this._settingService = _settingFactory.register(
      AugmentDetectionMain.id,
      {
        enabled: { default: this.settings.enabled, schema: z.boolean() },
        overlayEnabled: { default: this.settings.overlayEnabled, schema: z.boolean() },
        ocrLanguage: {
          default: this.settings.ocrLanguage,
          schema: z.enum(['auto', 'chi_sim', 'eng'])
        }
      },
      this.settings
    )

    this._context = {
      namespace: AugmentDetectionMain.id,
      championData: this._championData,
      leagueClient: this._leagueClient,
      logger: this._logger,
      ipc: this._ipc,
      mobxUtils: this._mobxUtils,
      windowManager: this._windowManager,
      settings: this.settings,
      settingService: this._settingService,
      state: this.state
    }
    this._controller = new AugmentDetectionController(this._context)
    this._overlayController = new AugmentOverlayController(this._context)
    this._ipcHandlers = new AugmentDetectionIpcHandlers(this._context, this._controller)
  }

  async onInit() {
    await this._settingService.applyToState()

    this._mobxUtils.propSync(AugmentDetectionMain.id, 'state', this.state, [
      'status',
      'errorMessage',
      'lastResult',
      'overlayVisible'
    ])
    this._mobxUtils.propSync(AugmentDetectionMain.id, 'settings', this.settings, [
      'enabled',
      'overlayEnabled',
      'ocrLanguage'
    ])

    this._ipcHandlers.register()
    this._controller.watch()
    this._overlayController.watch()
  }

  async onDispose() {
    await this._controller.dispose()
  }
}
