import {
  LANGUAGES,
  SPEED_LIMIT_OPTIONS,
  THEME_OPTIONS,
  type AppSettings,
  type Language,
  type SpeedLimit,
  type ThemePreference
} from './types'

export const MAX_CONCURRENT_LIMIT = 16
export const MIN_CONCURRENT_LIMIT = 1
export const DEFAULT_MAX_CONCURRENT = 4
export const MAX_DOWNLOAD_PATH_LENGTH = 1024

export function createDefaultSettings(defaultDownloadPath: string): AppSettings {
  return {
    language: 'en',
    theme: 'dark',
    downloadPath: defaultDownloadPath,
    maxConcurrentDownloads: DEFAULT_MAX_CONCURRENT,
    speedLimitMbps: 0,
    notifyProgress: true,
    notifyComplete: false,
    autoCheckUpdates: true
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function oneOf<T extends string>(value: unknown, options: readonly T[]): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value)
}

function clampInteger(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)))
}

/**
 * Applies an untrusted partial patch to settings, ignoring unknown keys and
 * invalid values. Pure and shared so it can be unit-tested without Electron.
 */
export function normalizeSettings(
  current: AppSettings,
  patch: unknown,
  defaultDownloadPath: string
): AppSettings {
  if (!isRecord(patch)) {
    return { ...current }
  }

  const next: AppSettings = { ...current }

  if (oneOf<Language>(patch.language, LANGUAGES)) {
    next.language = patch.language
  }

  if (oneOf<ThemePreference>(patch.theme, THEME_OPTIONS)) {
    next.theme = patch.theme
  }

  if (typeof patch.downloadPath === 'string') {
    const trimmed = patch.downloadPath.trim()
    if (trimmed.length > 0 && trimmed.length <= MAX_DOWNLOAD_PATH_LENGTH) {
      next.downloadPath = trimmed
    }
  }

  if (
    typeof patch.maxConcurrentDownloads === 'number' &&
    Number.isFinite(patch.maxConcurrentDownloads)
  ) {
    next.maxConcurrentDownloads = clampInteger(
      patch.maxConcurrentDownloads,
      MIN_CONCURRENT_LIMIT,
      MAX_CONCURRENT_LIMIT
    )
  }

  if (
    typeof patch.speedLimitMbps === 'number' &&
    (SPEED_LIMIT_OPTIONS as readonly number[]).includes(patch.speedLimitMbps)
  ) {
    next.speedLimitMbps = patch.speedLimitMbps as SpeedLimit
  }

  if (typeof patch.notifyProgress === 'boolean') {
    next.notifyProgress = patch.notifyProgress
  }

  if (typeof patch.notifyComplete === 'boolean') {
    next.notifyComplete = patch.notifyComplete
  }

  if (typeof patch.autoCheckUpdates === 'boolean') {
    next.autoCheckUpdates = patch.autoCheckUpdates
  }

  // Guard against malformed current values leaking through default path logic.
  if (next.downloadPath.length === 0) {
    next.downloadPath = defaultDownloadPath
  }

  return next
}
