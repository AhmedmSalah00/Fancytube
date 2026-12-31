export const LANGUAGES = ['en', 'ar'] as const
export type Language = (typeof LANGUAGES)[number]

export const THEME_OPTIONS = ['system', 'dark', 'light'] as const
export type ThemePreference = (typeof THEME_OPTIONS)[number]

export const SPEED_LIMIT_OPTIONS = [0, 1, 2, 5, 10, 20, 50, 100] as const
export type SpeedLimit = (typeof SPEED_LIMIT_OPTIONS)[number]
/** 0 means "Unlimited"; any other value is a cap in MB/s. */

export interface AppSettings {
  language: Language
  theme: ThemePreference
  downloadPath: string
  maxConcurrentDownloads: number
  speedLimitMbps: SpeedLimit
  notifyProgress: boolean
  notifyComplete: boolean
  autoCheckUpdates: boolean
}

export interface AppInfo {
  version: string
  repositoryUrl: string
  isPackaged: boolean
  platform: string
}

export interface BootstrapData {
  settings: AppSettings
  onboardingComplete: boolean
  appInfo: AppInfo
}

export type UpdateCheckStatus = 'up-to-date' | 'update-available' | 'no-releases' | 'error'

export interface UpdateCheckResult {
  status: UpdateCheckStatus
  currentVersion: string
  latestVersion?: string
  releaseUrl?: string
  message?: string
  checkedAt: number
}

export type { DownloadProgressEvent } from './download'

export type Route = 'home' | 'play' | 'downloads' | 'plugins' | 'settings' | 'player'
export type HomeTab = 'search' | 'youtube' | 'music'
export type SettingsSection =
  | 'download'
  | 'notifications'
  | 'theme'
  | 'vault'
  | 'language'
  | 'about'
  | 'download-engine'

export const SETTINGS_SECTIONS: readonly SettingsSection[] = [
  'download',
  'notifications',
  'theme',
  'vault',
  'language',
  'about',
  'download-engine'
]

// Import from download module (avoids circular dependency)
export type { DownloadJob, DownloadMetadata, DownloadSelection, QueueConfig } from './download'