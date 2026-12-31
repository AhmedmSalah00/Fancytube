import { WebContentsView, type BrowserWindow, type Session } from 'electron'
import {
  EMBEDDED_PARTITIONS,
  SITE_HOME_URLS,
  isEmbeddedKey,
  isHttpUrl,
  sanitizeDownloadRequest,
  type BrowserPresentRequest,
  type DownloadRequest,
  type EmbeddedKey,
  type EmbeddedState,
  type ViewBounds
} from '@shared/browse'
import { EMBEDDED_CSS } from '@shared/embedded-css'

/** At most this many WebContentsViews stay alive; the least recently used hidden ones are evicted. */
const MAX_LIVE_VIEWS = 4
const VIEW_BACKGROUND = '#0b0d13'
const ALLOWED_PERMISSIONS = new Set(['clipboard-sanitized-write'])
const ERR_ABORTED = -3

export interface EmbeddedBrowserOptions {
  window: BrowserWindow
  preloadPath: string
  userAgent: string
  onState: (state: EmbeddedState) => void
  onDownloadRequest: (request: DownloadRequest) => void
}

interface ManagedView {
  key: EmbeddedKey
  view: WebContentsView
  lastUsedAt: number
  loadedOnce: boolean
  requestedUrl: string | null
  failed: boolean
  errorCode: number | null
  errorDescription: string | null
  errorUrl: string | null
}

const hardenedSessions = new WeakSet<Session>()

function hardenSession(session: Session): void {
  if (hardenedSessions.has(session)) return
  hardenedSessions.add(session)

  // The embedded sites only need clipboard write access (copy buttons, share
  // dialogs). Camera, microphone, notifications, geolocation, etc. are denied.
  session.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(ALLOWED_PERMISSIONS.has(permission))
  })
  session.setPermissionCheckHandler((_webContents, permission) => {
    return ALLOWED_PERMISSIONS.has(permission)
  })

  // Files only enter the machine through Fancytube's own download engine.
  session.on('will-download', (event) => {
    event.preventDefault()
  })
}

function normalizeUrl(raw: string): string {
  try {
    return new URL(raw).toString()
  } catch {
    return raw
  }
}

function clampBounds(bounds: ViewBounds): ViewBounds {
  return {
    x: Math.max(0, Math.round(bounds.x)),
    y: Math.max(0, Math.round(bounds.y)),
    width: Math.max(1, Math.round(bounds.width)),
    height: Math.max(1, Math.round(bounds.height))
  }
}

/**
 * Owns the native WebContentsViews that host YouTube, YouTube Music, the web
 * search providers and direct-URL browsing. One view is attached to the main
 * window at a time, positioned over the rectangle reported by the renderer.
 */
export class EmbeddedBrowser {
  private readonly views = new Map<EmbeddedKey, ManagedView>()
  private visibleKey: EmbeddedKey | null = null
  private visibleBounds: ViewBounds | null = null
  private destroyed = false

  constructor(private readonly options: EmbeddedBrowserOptions) {}

  present(request: BrowserPresentRequest): boolean {
    if (this.destroyed || !isEmbeddedKey(request.key)) return false
    const managed = this.ensureView(request.key)
    if (!managed) return false
    managed.lastUsedAt = Date.now()

    const wasFailed = managed.failed
    let urlToLoad: string | null = null

    if (request.url) {
      const normalized = normalizeUrl(request.url)
      const current = managed.view.webContents.getURL()
      if (
        request.force === true ||
        wasFailed ||
        managed.requestedUrl !== normalized ||
        current.length === 0
      ) {
        urlToLoad = normalized
      }
    } else if (!managed.loadedOnce) {
      urlToLoad = SITE_HOME_URLS[request.key]
    } else if (wasFailed) {
      urlToLoad = managed.requestedUrl ?? SITE_HOME_URLS[request.key]
    }

    this.attach(request.key)
    this.applyBounds(request.bounds)

    if (urlToLoad) {
      this.load(managed, urlToLoad)
    } else {
      this.emitState(managed)
    }

    this.evict()
    return true
  }

  hide(key: EmbeddedKey): void {
    if (this.visibleKey === key) this.detachVisible()
  }

  setBounds(key: EmbeddedKey, bounds: ViewBounds): void {
    if (!isEmbeddedKey(key)) return
    const clamped = clampBounds(bounds)
    this.visibleBounds = clamped
    if (this.visibleKey !== key) return
    const managed = this.views.get(key)
    if (managed) managed.view.setBounds(clamped)
  }

  navigate(key: EmbeddedKey, rawUrl: string): boolean {
    if (this.destroyed || !isEmbeddedKey(key) || !isHttpUrl(rawUrl)) return false
    const managed = this.ensureView(key)
    if (!managed) return false
    managed.lastUsedAt = Date.now()
    this.attach(key)
    if (this.visibleBounds) managed.view.setBounds(this.visibleBounds)
    this.load(managed, rawUrl)
    this.evict()
    return true
  }

  goBack(key: EmbeddedKey): void {
    const managed = this.views.get(key)
    if (!managed || this.destroyed) return
    if (!managed.view.webContents.navigationHistory.canGoBack()) return
    this.attach(key)
    managed.view.webContents.navigationHistory.goBack()
  }

  goForward(key: EmbeddedKey): void {
    const managed = this.views.get(key)
    if (!managed || this.destroyed) return
    if (!managed.view.webContents.navigationHistory.canGoForward()) return
    this.attach(key)
    managed.view.webContents.navigationHistory.goForward()
  }

  reload(key: EmbeddedKey): void {
    const managed = this.views.get(key)
    if (!managed || this.destroyed) return
    managed.lastUsedAt = Date.now()
    this.attach(key)
    if (managed.failed) {
      this.load(managed, managed.errorUrl ?? managed.requestedUrl ?? SITE_HOME_URLS[key])
      return
    }
    managed.view.webContents.reload()
  }

  stop(key: EmbeddedKey): void {
    this.views.get(key)?.view.webContents.stop()
  }

  /** Validates a click coming from an embedded preload and forwards it to the renderer. */
  handleDownloadClick(senderId: number, payload: unknown): boolean {
    for (const managed of this.views.values()) {
      const contents = managed.view.webContents
      if (contents.id !== senderId) continue
      if (contents.isDestroyed()) return false
      const request = sanitizeDownloadRequest(payload, contents.getURL())
      if (!request) return false
      this.options.onDownloadRequest(request)
      return true
    }
    return false
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.detachVisible()
    for (const managed of this.views.values()) {
      try {
        if (!managed.view.webContents.isDestroyed()) managed.view.webContents.close()
      } catch {
        // The window may already be tearing its children down.
      }
    }
    this.views.clear()
  }

  private ensureView(key: EmbeddedKey): ManagedView | null {
    const existing = this.views.get(key)
    if (existing) return existing
    if (this.destroyed || this.options.window.isDestroyed()) return null

    const view = new WebContentsView({
      webPreferences: {
        preload: this.options.preloadPath,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        partition: EMBEDDED_PARTITIONS[key],
        spellcheck: false,
        safeDialogs: true
      }
    })
    view.setBackgroundColor(VIEW_BACKGROUND)

    const contents = view.webContents
    hardenSession(contents.session)
    contents.setUserAgent(this.options.userAgent)

    const managed: ManagedView = {
      key,
      view,
      lastUsedAt: Date.now(),
      loadedOnce: false,
      requestedUrl: null,
      failed: false,
      errorCode: null,
      errorDescription: null,
      errorUrl: null
    }

    contents.setWindowOpenHandler(({ url }) => {
      if (isHttpUrl(url)) {
        this.load(managed, url)
      }
      return { action: 'deny' }
    })

    contents.on('will-navigate', (event, url) => {
      if (!isHttpUrl(url)) event.preventDefault()
    })

    contents.on('will-redirect', (event, url) => {
      if (!isHttpUrl(url)) event.preventDefault()
    })

    contents.on('dom-ready', () => {
      if (this.destroyed) return
      void contents.insertCSS(EMBEDDED_CSS).catch(() => undefined)
    })

    contents.on('did-start-navigation', (_event, _url, isInPlace, isMainFrame) => {
      if (isMainFrame && !isInPlace) {
        managed.failed = false
        managed.errorCode = null
        managed.errorDescription = null
        managed.errorUrl = null
        this.emitState(managed)
      }
    })

    contents.on('did-start-loading', () => this.emitState(managed))
    contents.on('did-stop-loading', () => this.emitState(managed))
    contents.on('did-navigate', () => this.emitState(managed))
    contents.on('did-navigate-in-page', (_event, _url, isMainFrame) => {
      if (isMainFrame) this.emitState(managed)
    })
    contents.on('page-title-updated', () => this.emitState(managed))

    contents.on(
      'did-fail-load',
      (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
        if (!isMainFrame || errorCode === ERR_ABORTED) return
        managed.failed = true
        managed.errorCode = errorCode
        managed.errorDescription = errorDescription || null
        managed.errorUrl = isHttpUrl(validatedURL) ? validatedURL : managed.requestedUrl
        if (this.visibleKey === key) this.detachVisible()
        this.emitState(managed)
      }
    )

    contents.on('render-process-gone', (_event, details) => {
      managed.failed = true
      managed.errorCode = null
      managed.errorDescription = `Renderer stopped (${details.reason}).`
      managed.errorUrl = managed.requestedUrl
      if (this.visibleKey === key) this.detachVisible()
      this.emitState(managed)
    })

    this.views.set(key, managed)
    return managed
  }

  private load(managed: ManagedView, rawUrl: string): void {
    const normalized = normalizeUrl(rawUrl)
    managed.requestedUrl = normalized
    managed.loadedOnce = true
    managed.failed = false
    managed.errorCode = null
    managed.errorDescription = null
    managed.errorUrl = null
    void managed.view.webContents.loadURL(normalized).catch(() => {
      // did-fail-load reports the details to the renderer.
    })
    this.emitState(managed)
  }

  private attach(key: EmbeddedKey): void {
    const managed = this.views.get(key)
    if (!managed) return
    if (this.options.window.isDestroyed()) return
    if (this.visibleKey === key) return

    if (this.visibleKey) {
      const previous = this.views.get(this.visibleKey)
      if (previous) {
        try {
          this.options.window.contentView.removeChildView(previous.view)
        } catch {
          // Ignore views already removed by a window teardown.
        }
      }
    }

    this.visibleKey = key
    this.options.window.contentView.addChildView(managed.view)
    if (this.visibleBounds) managed.view.setBounds(this.visibleBounds)
  }

  private detachVisible(): void {
    const key = this.visibleKey
    if (!key) return
    this.visibleKey = null
    const managed = this.views.get(key)
    if (!managed) return
    if (this.options.window.isDestroyed()) return
    try {
      this.options.window.contentView.removeChildView(managed.view)
    } catch {
      // Ignore views already removed by a window teardown.
    }
  }

  private applyBounds(bounds: ViewBounds): void {
    const clamped = clampBounds(bounds)
    this.visibleBounds = clamped
    if (!this.visibleKey) return
    const managed = this.views.get(this.visibleKey)
    if (managed) managed.view.setBounds(clamped)
  }

  private emitState(managed: ManagedView): void {
    if (this.destroyed || !this.views.has(managed.key)) return
    this.options.onState(this.stateFor(managed))
  }

  private stateFor(managed: ManagedView): EmbeddedState {
    const contents = managed.view.webContents
    let canGoBack = false
    let canGoForward = false
    try {
      const history = contents.navigationHistory
      canGoBack = history.canGoBack()
      canGoForward = history.canGoForward()
    } catch {
      // History is unavailable while the view is being destroyed.
    }

    const liveUrl = contents.isDestroyed() ? '' : contents.getURL()
    return {
      key: managed.key,
      url: managed.failed ? (managed.errorUrl ?? liveUrl) : liveUrl,
      title: contents.isDestroyed() ? '' : contents.getTitle(),
      canGoBack,
      canGoForward,
      isLoading: contents.isDestroyed() ? false : contents.isLoading(),
      failed: managed.failed,
      errorCode: managed.errorCode,
      errorDescription: managed.errorDescription,
      errorUrl: managed.errorUrl
    }
  }

  private evict(): void {
    while (this.views.size > MAX_LIVE_VIEWS) {
      let victim: ManagedView | null = null
      for (const managed of this.views.values()) {
        if (managed.key === this.visibleKey) continue
        if (!victim || managed.lastUsedAt < victim.lastUsedAt) {
          victim = managed
        }
      }
      if (!victim) break
      if (this.visibleKey === victim.key) this.detachVisible()
      this.views.delete(victim.key)
      try {
        if (!victim.view.webContents.isDestroyed()) victim.view.webContents.close()
      } catch {
        // Ignore an already closed view.
      }
    }
  }
}
