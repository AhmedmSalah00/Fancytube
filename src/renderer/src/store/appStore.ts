import { create } from 'zustand'
import {
  isWebProvider,
  type DownloadRequest,
  type EmbeddedState,
  type NativeScope,
  type SearchScope
} from '@shared/browse'
import type { MediaCard } from '@shared/providers/types'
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

export type SearchStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface BrowserTarget {
  url: string
  nonce: number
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

  /** Raw text currently in the Home search input. */
  searchInput: string
  /** Last query submitted for native YouTube / YouTube Music search. */
  searchQuery: string
  searchScope: SearchScope
  searchStatus: SearchStatus
  searchResults: MediaCard[]
  searchPartial: boolean
  searchError: string | null
  /** Direct URL or card currently open in the built-in `web` view. */
  browserTarget: BrowserTarget | null
  embeddedState: EmbeddedState | null
  pendingDownload: DownloadRequest | null

  init: () => Promise<void>
  navigate: (route: Route) => void
  setHomeTab: (tab: HomeTab) => void
  setSettingsSection: (section: SettingsSection) => void
  setMaximized: (value: boolean) => void
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>
  resetSettings: () => Promise<void>
  completeOnboarding: () => Promise<void>
  checkForUpdates: () => Promise<void>

  setSearchInput: (value: string) => void
  submitQuery: (query: string) => void
  submitToProvider: (query: string) => void
  setSearchScope: (scope: SearchScope) => void
  runSearch: (query: string, scope: NativeScope) => Promise<void>
  retrySearch: () => void
  openInBrowser: (url: string) => void
  closeBrowser: () => void
  leaveBrowser: () => void
  setEmbeddedState: (state: EmbeddedState | null) => void
  setPendingDownload: (request: DownloadRequest | null) => void
}

let removeMaximizedListener: (() => void) | null = null
let searchRequestId = 0
let browserNavigationId = 0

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

  searchInput: '',
  searchQuery: '',
  searchScope: 'all',
  searchStatus: 'idle',
  searchResults: [],
  searchPartial: false,
  searchError: null,
  browserTarget: null,
  embeddedState: null,
  pendingDownload: null,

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

  navigate: (route) => {
    if (route !== 'home') {
      set({ route })
      return
    }

    const state = get()
    set({ route: 'home', homeTab: 'search', browserTarget: null })
    if (isWebProvider(state.searchScope)) {
      set({ searchScope: 'all' })
      if (state.searchQuery) void get().runSearch(state.searchQuery, 'all')
    }
  },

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
  },

  setSearchInput: (value) => set({ searchInput: value }),

  submitQuery: (query) => {
    const trimmed = query.trim()
    if (!trimmed) return
    void get().runSearch(trimmed, 'all')
  },

  // Used while a web provider tab (Google, TikTok, …) is active: the query
  // drives that site's own search page in the embedded view.
  submitToProvider: (query) => {
    const trimmed = query.trim()
    if (!trimmed) return
    set({ searchQuery: trimmed, browserTarget: null })
  },

  setSearchScope: (scope) => {
    const { searchQuery } = get()
    set({ searchScope: scope, browserTarget: null })
    if (isWebProvider(scope)) return
    if (searchQuery) void get().runSearch(searchQuery, scope)
  },

  runSearch: async (query, scope) => {
    const trimmed = query.trim()
    if (!trimmed) return
    const requestId = ++searchRequestId
    set({
      searchQuery: trimmed,
      searchScope: scope,
      searchStatus: 'loading',
      searchResults: [],
      searchPartial: false,
      searchError: null,
      browserTarget: null
    })

    try {
      const response = await window.fancytube.searchMedia(trimmed, scope)
      if (requestId !== searchRequestId) return
      set({
        searchStatus: 'ready',
        searchResults: response.cards,
        searchPartial: response.partial,
        searchError: null
      })
    } catch (error) {
      if (requestId !== searchRequestId) return
      set({
        searchStatus: 'error',
        searchResults: [],
        searchPartial: false,
        searchError: error instanceof Error ? error.message : 'Unknown search error.'
      })
    }
  },

  retrySearch: () => {
    const { searchQuery, searchScope } = get()
    if (!searchQuery || isWebProvider(searchScope)) return
    void get().runSearch(searchQuery, searchScope)
  },

  openInBrowser: (url) => {
    browserNavigationId += 1
    set({ homeTab: 'search', browserTarget: { url, nonce: browserNavigationId } })
  },

  closeBrowser: () => set({ browserTarget: null }),

  leaveBrowser: () => {
    const { browserTarget, searchScope } = get()
    if (browserTarget) {
      set({ browserTarget: null })
      return
    }
    if (isWebProvider(searchScope)) {
      get().setSearchScope('all')
    }
  },

  setEmbeddedState: (embeddedState) => set({ embeddedState }),
  setPendingDownload: (pendingDownload) => set({ pendingDownload })
}))
