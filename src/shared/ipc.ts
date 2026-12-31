/** IPC channel names shared by main and preload. */
export const IPC = {
  appBootstrap: 'app:bootstrap',
  appInfo: 'app:info',
  appOpenExternal: 'app:open-external',
  onboardingComplete: 'onboarding:complete',
  settingsUpdate: 'settings:update',
  settingsReset: 'settings:reset',
  dialogChooseDownloadFolder: 'dialog:choose-download-folder',
  updatesCheck: 'updates:check',
  windowMinimize: 'window:minimize',
  windowToggleMaximize: 'window:toggle-maximize',
  windowClose: 'window:close',
  windowIsMaximized: 'window:is-maximized',
  windowMaximizedChanged: 'window:maximized-changed',
  searchMedia: 'search:media',
  browserPresent: 'browser:present',
  browserHide: 'browser:hide',
  browserSetBounds: 'browser:set-bounds',
  browserNavigate: 'browser:navigate',
  browserGoBack: 'browser:go-back',
  browserGoForward: 'browser:go-forward',
  browserReload: 'browser:reload',
  browserStop: 'browser:stop',
  browserStateChanged: 'browser:state-changed',
  browserDownloadRequest: 'browser:download-request',
  embeddedDownloadClick: 'embedded:download-click',

  // Download engine
  downloadStart: 'download:start',
  downloadPause: 'download:pause',
  downloadResume: 'download:resume',
  downloadCancel: 'download:cancel',
  downloadRetry: 'download:retry',
  downloadRemove: 'download:remove',
  downloadClearHistory: 'download:clear-history',
  downloadProgress: 'download:progress',
  downloadCompleted: 'download:completed',
  downloadError: 'download:error',
  downloadHistory: 'download:history',

  // Player
  playerPlay: 'player:play',
  playerPause: 'player:pause',
  playerStop: 'player:stop',
  playerSeek: 'player:seek',
  playerSetVolume: 'player:volume',
  playerSetRate: 'player:rate',
  playerLoad: 'player:load'
} as const

export const REPOSITORY_URL = 'https://github.com/AhmedmSalah00/Fancytube'
export const RELEASES_URL = `${REPOSITORY_URL}/releases`
