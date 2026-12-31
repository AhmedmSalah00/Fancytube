import type {
  BrowserPresentRequest,
  DownloadRequest,
  EmbeddedKey,
  EmbeddedState,
  NativeScope,
  ViewBounds
} from './browse'
import type { SearchResponse } from './providers/types'
import type { AppInfo, AppSettings, BootstrapData, UpdateCheckResult } from './types'

export interface FancytubeWindowApi {
  minimize: () => Promise<void>
  toggleMaximize: () => Promise<void>
  close: () => Promise<void>
  isMaximized: () => Promise<boolean>
  onMaximizedChange: (callback: (isMaximized: boolean) => void) => () => void
}

export interface FancytubeBrowserApi {
  present: (request: BrowserPresentRequest) => Promise<boolean>
  hide: (key: EmbeddedKey) => Promise<void>
  setBounds: (key: EmbeddedKey, bounds: ViewBounds) => Promise<void>
  navigate: (key: EmbeddedKey, url: string) => Promise<boolean>
  goBack: (key: EmbeddedKey) => Promise<void>
  goForward: (key: EmbeddedKey) => Promise<void>
  reload: (key: EmbeddedKey) => Promise<void>
  stop: (key: EmbeddedKey) => Promise<void>
  onState: (callback: (state: EmbeddedState) => void) => () => void
  onDownloadRequest: (callback: (request: DownloadRequest) => void) => () => void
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
  searchMedia: (query: string, scope: NativeScope) => Promise<SearchResponse>
  browser: FancytubeBrowserApi
  window: FancytubeWindowApi
}
