import type { AppInfo, AppSettings, BootstrapData, UpdateCheckResult } from './types'

export interface FancytubeWindowApi {
  minimize: () => Promise<void>
  toggleMaximize: () => Promise<void>
  close: () => Promise<void>
  isMaximized: () => Promise<boolean>
  onMaximizedChange: (callback: (isMaximized: boolean) => void) => () => void
}

export interface FancytubeApi {
  getBootstrap: () => Promise<BootstrapData>
  getAppInfo: () => Promise<AppInfo>
  openExternal: (url: string) => Promise<boolean>
  completeOnboarding: () => Promise<void>
  updateSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>
  resetSettings: () => Promise<AppSettings>
  chooseDownloadFolder: () => Promise<string | null>
  checkForUpdates: () => Promise<UpdateCheckResult>
  window: FancytubeWindowApi
}
