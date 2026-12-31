import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AppStateStore } from '../src/main/state-store'
import { createDefaultSettings } from '@shared/settings'

const DEFAULT_PATH = 'C:\\Users\\Test\\Downloads\\Fancytube'

let tempDir: string

function statePath(): string {
  return join(tempDir, 'userData', 'state.json')
}

beforeEach(() => {
  tempDir = mkdtempSync(join(tmpdir(), 'fancytube-state-'))
})

afterEach(() => {
  rmSync(tempDir, { recursive: true, force: true })
})

describe('AppStateStore', () => {
  it('starts from defaults when no state file exists', () => {
    const store = new AppStateStore(statePath(), DEFAULT_PATH)

    expect(store.getSettings()).toEqual(createDefaultSettings(DEFAULT_PATH))
    expect(store.getOnboardingComplete()).toBe(false)
    expect(existsSync(statePath())).toBe(false)
  })

  it('persists onboarding completion and reloads it', () => {
    const store = new AppStateStore(statePath(), DEFAULT_PATH)
    store.completeOnboarding()

    expect(store.getOnboardingComplete()).toBe(true)
    expect(existsSync(statePath())).toBe(true)

    const reloaded = new AppStateStore(statePath(), DEFAULT_PATH)
    expect(reloaded.getOnboardingComplete()).toBe(true)
  })

  it('persists valid settings updates and reloads them', () => {
    const store = new AppStateStore(statePath(), DEFAULT_PATH)

    const saved = store.updateSettings({
      language: 'ar',
      theme: 'light',
      downloadPath: 'D:\\Media\\Fancytube',
      maxConcurrentDownloads: 6,
      speedLimitMbps: 20,
      notifyProgress: false,
      notifyComplete: true,
      autoCheckUpdates: false
    })

    expect(saved.language).toBe('ar')
    expect(saved.theme).toBe('light')
    expect(saved.downloadPath).toBe('D:\\Media\\Fancytube')

    const reloaded = new AppStateStore(statePath(), DEFAULT_PATH)
    expect(reloaded.getSettings()).toEqual(saved)
  })

  it('sanitises invalid updates before they reach disk', () => {
    const store = new AppStateStore(statePath(), DEFAULT_PATH)

    const saved = store.updateSettings({
      theme: 'neon',
      maxConcurrentDownloads: 999,
      speedLimitMbps: 3,
      notifyComplete: 'yes',
      injected: true
    })

    expect(saved.theme).toBe('dark')
    expect(saved.maxConcurrentDownloads).toBe(16)
    expect(saved.speedLimitMbps).toBe(0)
    expect(saved.notifyComplete).toBe(false)
    expect(saved).not.toHaveProperty('injected')

    const raw = JSON.parse(readFileSync(statePath(), 'utf8')) as {
      settings: Record<string, unknown>
    }
    expect(raw.settings.theme).toBe('dark')
    expect(raw.settings).not.toHaveProperty('injected')
  })

  it('resets settings but keeps onboarding complete', () => {
    const store = new AppStateStore(statePath(), DEFAULT_PATH)
    store.completeOnboarding()
    store.updateSettings({ language: 'ar', theme: 'light', maxConcurrentDownloads: 9 })

    const reset = store.resetSettings()

    expect(reset).toEqual(createDefaultSettings(DEFAULT_PATH))
    expect(store.getOnboardingComplete()).toBe(true)
    expect(new AppStateStore(statePath(), DEFAULT_PATH).getOnboardingComplete()).toBe(true)
  })

  it('returns copies so callers cannot mutate internal state', () => {
    const store = new AppStateStore(statePath(), DEFAULT_PATH)
    const first = store.getSettings()
    first.theme = 'light'
    first.maxConcurrentDownloads = 100

    expect(store.getSettings().theme).toBe('dark')
    expect(store.getSettings().maxConcurrentDownloads).toBe(4)
  })

  it('backs up a corrupt file and continues with defaults', () => {
    const filePath = statePath()
    const store = new AppStateStore(filePath, DEFAULT_PATH)
    store.updateSettings({ theme: 'light' })
    const corrupt = '{ not valid json'
    writeFileSync(filePath, corrupt, 'utf8')

    const recovered = new AppStateStore(filePath, DEFAULT_PATH)

    expect(recovered.getSettings()).toEqual(createDefaultSettings(DEFAULT_PATH))
    expect(recovered.getOnboardingComplete()).toBe(false)
    expect(readFileSync(`${filePath}.corrupt`, 'utf8')).toBe(corrupt)
  })

  it('sanitises individual fields from a malformed stored state', () => {
    const filePath = statePath()
    const store = new AppStateStore(filePath, DEFAULT_PATH)
    store.completeOnboarding()
    store.updateSettings({ theme: 'light' })
    writeFileSync(
      filePath,
      JSON.stringify({
        version: 1,
        onboardingComplete: 'yes',
        settings: {
          language: 'ar',
          theme: 'not-a-theme',
          downloadPath: '',
          maxConcurrentDownloads: 100,
          speedLimitMbps: 5,
          notifyProgress: false
        }
      }),
      'utf8'
    )

    const recovered = new AppStateStore(filePath, DEFAULT_PATH)
    const settings = recovered.getSettings()

    expect(recovered.getOnboardingComplete()).toBe(false)
    expect(settings.language).toBe('ar')
    expect(settings.theme).toBe('dark')
    expect(settings.downloadPath).toBe(DEFAULT_PATH)
    expect(settings.maxConcurrentDownloads).toBe(16)
    expect(settings.speedLimitMbps).toBe(5)
    expect(settings.notifyProgress).toBe(false)
    expect(settings.notifyComplete).toBe(false)
  })

  it('does not leave a temporary file behind after persisting', () => {
    const filePath = statePath()
    const store = new AppStateStore(filePath, DEFAULT_PATH)
    store.updateSettings({ theme: 'light' })

    expect(existsSync(`${filePath}.tmp`)).toBe(false)
    const raw = JSON.parse(readFileSync(filePath, 'utf8')) as { version: number }
    expect(raw.version).toBe(1)
  })

  it('ignores repeated onboarding completion calls', () => {
    const store = new AppStateStore(statePath(), DEFAULT_PATH)
    store.completeOnboarding()
    const firstRaw = readFileSync(statePath(), 'utf8')
    store.completeOnboarding()
    expect(readFileSync(statePath(), 'utf8')).toBe(firstRaw)
  })
})
