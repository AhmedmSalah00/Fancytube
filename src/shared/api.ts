import type {
  BrowserPresentRequest,
  DownloadRequest,
  EmbeddedKey,
  EmbeddedState,
  NativeScope,
  ViewBounds
} from './browse'
import type { SearchResponse } from './providers/types'
import type {
  AppInfo,
  AppSettings,
  BootstrapData,
  DownloadJob,
  DownloadMetadata,
  DownloadProgressEvent,
  DownloadSelection,
  QueueConfig,
  UpdateCheckResult
} from './types'
import type { DownloadCompleteEvent, DownloadErrorEvent } from './download'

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

export interface FancytubeDownloadApi {
  start: (metadata: DownloadMetadata, selection: DownloadSelection) => Promise<string>
  pause: (jobId: string) => Promise<void>
  resume: (jobId: string) => Promise<void>
  cancel: (jobId: string) => Promise<void>
  retry: (jobId: string) => Promise<void>
  remove: (jobId: string, deleteFile: boolean) => Promise<void>
  getQueueConfig: () => Promise<QueueConfig>
  updateQueueConfig: (config: Partial<QueueConfig>) => Promise<QueueConfig>
  onProgress: (callback: (event: DownloadProgressEvent) => void) => () => void
  onCompleted: (callback: (event: DownloadCompleteEvent) => void) => () => void
  onError: (callback: (event: DownloadErrorEvent) => void) => () => void
  loadHistory: () => Promise<{ inProgress: DownloadJob[]; completed: DownloadJob[] }>
  clearHistory: () => Promise<void>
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
  download: FancytubeDownloadApi
}
