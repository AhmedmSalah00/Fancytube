import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync
} from 'node:fs'
import { dirname } from 'node:path'
import { createDefaultSettings, normalizeSettings } from '@shared/settings'
import type { AppSettings } from '@shared/types'

interface PersistedState {
  version: 1
  onboardingComplete: boolean
  settings: AppSettings
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Durable JSON state store. Electron-free on purpose so it can be unit-tested
 * with a temporary directory. Writes are atomic (temp file + rename).
 */
export class AppStateStore {
  private state: PersistedState

  constructor(
    private readonly filePath: string,
    private readonly defaultDownloadPath: string
  ) {
    this.state = this.load()
  }

  getSettings(): AppSettings {
    return { ...this.state.settings }
  }

  getOnboardingComplete(): boolean {
    return this.state.onboardingComplete
  }

  updateSettings(patch: unknown): AppSettings {
    this.state = {
      ...this.state,
      settings: normalizeSettings(this.state.settings, patch, this.defaultDownloadPath)
    }
    this.persist()
    return this.getSettings()
  }

  resetSettings(): AppSettings {
    this.state = {
      ...this.state,
      settings: createDefaultSettings(this.defaultDownloadPath)
    }
    this.persist()
    return this.getSettings()
  }

  completeOnboarding(): void {
    if (this.state.onboardingComplete) return
    this.state = { ...this.state, onboardingComplete: true }
    this.persist()
  }

  private defaults(): PersistedState {
    return {
      version: 1,
      onboardingComplete: false,
      settings: createDefaultSettings(this.defaultDownloadPath)
    }
  }

  private load(): PersistedState {
    if (!existsSync(this.filePath)) {
      return this.defaults()
    }

    try {
      const raw: unknown = JSON.parse(readFileSync(this.filePath, 'utf8'))
      const defaults = this.defaults()

      if (!isRecord(raw)) {
        return defaults
      }

      return {
        version: 1,
        onboardingComplete: raw.onboardingComplete === true,
        settings: normalizeSettings(
          defaults.settings,
          isRecord(raw.settings) ? raw.settings : {},
          this.defaultDownloadPath
        )
      }
    } catch {
      // Preserve the unreadable file for troubleshooting instead of silently
      // destroying it, then continue with clean defaults.
      try {
        if (existsSync(this.filePath)) {
          copyFileSync(this.filePath, `${this.filePath}.corrupt`)
        }
      } catch {
        // Best-effort backup only.
      }
      return this.defaults()
    }
  }

  private persist(): void {
    mkdirSync(dirname(this.filePath), { recursive: true })
    const tempPath = `${this.filePath}.tmp`
    writeFileSync(tempPath, `${JSON.stringify(this.state, null, 2)}\n`, 'utf8')
    renameSync(tempPath, this.filePath)
  }
}
