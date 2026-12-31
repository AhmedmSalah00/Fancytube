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
  windowMaximizedChanged: 'window:maximized-changed'
} as const

export const REPOSITORY_URL = 'https://github.com/AhmedmSalah00/Fancytube'
export const RELEASES_URL = `${REPOSITORY_URL}/releases`
