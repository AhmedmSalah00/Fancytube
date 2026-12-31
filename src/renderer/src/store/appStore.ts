import { create } from 'zustand'
import type {
  AppInfo,
  AppSettings,
  HomeTab,
  Route,
  SettingsSection,
  UpdateCheckResult
} from '@shared/types'

interface UpdateState {
  checking: boolean
  result: UpdateCheckResult | null
}

interface AppState {
  ready: boolean
  bootError: string | null
  onboardingComplete: boolean
  settings: AppSettings | null
  appInfo: AppInfo | null
  route: Route
  homeTab: HomeTab
  settingsSection: SettingsSection
  isMaximized: boolean
  update: UpdateState
  init: () => Promise<void>
  navigate: (route: Route) => void
  setHomeTab: (tab: HomeTab) => void
  setSettingsSection: (section: SettingsSection) => void
  setMaximized: (value: boolean) => void
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>
  resetSettings: () => Promise<void>
  completeOnboarding: () => Promise<void>
  checkForUpdates: () => Promise<void>
}

let removeMaximizedListener: (() => void) | null = null

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  bootError: null,
  onboardingComplete: false,
  settings: null,
  appInfo: null,
  route: 'home',
  homeTab: 'search',
  settingsSection: 'download',
  isMaximized: false,
  update: { checking: false, result: null },

  init: async () => {
    if (get().ready) return

    try {
      if (typeof window.fancytube === 'undefined') {
        set({
          ready: true,
          bootError: 'The preload bridge is not available.'
        })
        return
      }

      const bridge = window.fancytube
      const bootstrap = await bridge.getBootstrap()
      const maximized = await bridge.window.isMaximized()

      removeMaximizedListener?.()
      removeMaximizedListener = bridge.window.onMaximizedChange((value) => {
        set({ isMaximized: value })
      })

      set({
        ready: true,
        bootError: null,
        onboardingComplete: bootstrap.onboardingComplete,
        settings: bootstrap.settings,
        appInfo: bootstrap.appInfo,
        isMaximized: maximized
      })

      if (bootstrap.settings.autoCheckUpdates) {
        void get().checkForUpdates()
      }
    } catch (error) {
      set({
        ready: true,
        bootError: error instanceof Error ? error.message : 'Unknown startup error.'
      })
    }
  },

  navigate: (route) => set({ route }),
  setHomeTab: (homeTab) => set({ homeTab }),
  setSettingsSection: (settingsSection) => set({ settingsSection }),
  setMaximized: (isMaximized) => set({ isMaximized }),

  updateSettings: async (patch) => {
    const previous = get().settings
    if (!previous) return

    // Optimistic update keeps switches and theme changes instant.
    set({ settings: { ...previous, ...patch } })

    try {
      const saved = await window.fancytube.updateSettings(patch)
      set({ settings: saved })
    } catch {
      set({ settings: previous })
    }
  },

  resetSettings: async () => {
    try {
      const saved = await window.fancytube.resetSettings()
      set({ settings: saved })
    } catch {
      // Keep current settings if the bridge fails.
    }
  },

  completeOnboarding: async () => {
    await window.fancytube.completeOnboarding()
    set({ onboardingComplete: true })
  },

  checkForUpdates: async () => {
    if (get().update.checking) return
    set((state) => ({ update: { ...state.update, checking: true } }))
    try {
      const result = await window.fancytube.checkForUpdates()
      set({ update: { checking: false, result } })
    } catch (error) {
      set({
        update: {
          checking: false,
          result: {
            status: 'error',
            currentVersion: get().appInfo?.version ?? '0.0.0',
            message: error instanceof Error ? error.message : 'Unknown error.',
            checkedAt: Date.now()
          }
        }
      })
    }
  }
}))
