import { useEffect, useRef, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2, RotateCw, WifiOff } from 'lucide-react'
import {
  SITE_HOME_URLS,
  type BrowserPresentRequest,
  type EmbeddedKey,
  type ViewBounds
} from '@shared/browse'
import { useAppStore } from '@renderer/store/appStore'

/**
 * Remembers which direct-navigation nonce each native view already processed so
 * that remounting a frame does not force a reload, while re-submitting the same
 * URL from the search bar does.
 */
const lastForcedNonce = new Map<EmbeddedKey, number>()

function measureBounds(element: HTMLElement): ViewBounds | null {
  const rect = element.getBoundingClientRect()
  if (rect.width < 1 || rect.height < 1) return null
  return {
    x: Math.max(0, Math.round(rect.left)),
    y: Math.max(0, Math.round(rect.top)),
    width: Math.max(1, Math.round(rect.width)),
    height: Math.max(1, Math.round(rect.height))
  }
}

function boundsKey(bounds: ViewBounds): string {
  return `${bounds.x}:${bounds.y}:${bounds.width}:${bounds.height}`
}

interface EmbeddedFrameProps {
  viewKey: EmbeddedKey
  /** URL to load. Omit to open the site's own home page on first use. */
  url?: string
  /** Changes whenever the user explicitly opens a URL, forcing a reload. */
  nonce?: number
  label: string
}

/**
 * Reserves a rectangle in the renderer and asks the main process to position a
 * native WebContentsView over it. Loading/error chrome lives in the DOM around
 * the reserved rectangle; the native view is only attached while the page is
 * healthy, so the error overlay stays visible when a load fails.
 */
export function EmbeddedFrame({ viewKey, url, nonce, label }: EmbeddedFrameProps): JSX.Element {
  const { t } = useTranslation()
  const hostRef = useRef<HTMLDivElement>(null)
  const state = useAppStore((store) =>
    store.embeddedState && store.embeddedState.key === viewKey ? store.embeddedState : null
  )

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const browser = window.fancytube.browser

    let disposed = false
    let frame = 0
    let lastKey = ''

    const sendBounds = (force: boolean): void => {
      if (disposed) return
      const bounds = measureBounds(host)
      if (!bounds) return
      const key = boundsKey(bounds)
      if (!force && key === lastKey) return
      lastKey = key
      const request: BrowserPresentRequest = { key: viewKey, bounds }
      if (url) request.url = url
      if (force) request.force = true
      void browser.present(request)
    }

    const scheduleBoundsUpdate = (): void => {
      if (disposed || frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        if (disposed) return
        const bounds = measureBounds(host)
        if (!bounds) return
        const key = boundsKey(bounds)
        if (key === lastKey) return
        lastKey = key
        void browser.setBounds(viewKey, bounds)
      })
    }

    const shouldForce = nonce !== undefined && lastForcedNonce.get(viewKey) !== nonce
    if (shouldForce) lastForcedNonce.set(viewKey, nonce)

    sendBounds(shouldForce)

    const observer = new ResizeObserver(scheduleBoundsUpdate)
    observer.observe(host)
    window.addEventListener('resize', scheduleBoundsUpdate)

    return () => {
      disposed = true
      observer.disconnect()
      window.removeEventListener('resize', scheduleBoundsUpdate)
      if (frame) window.cancelAnimationFrame(frame)
      void browser.hide(viewKey)
    }
  }, [viewKey, url, nonce])

  const loading = !state || state.isLoading
  const failed = state?.failed ?? false
  const retryUrl = state?.errorUrl ?? url ?? SITE_HOME_URLS[viewKey]
  const errorDetail = state
    ? [state.errorDescription, state.errorCode !== null ? `(${state.errorCode})` : null]
        .filter(Boolean)
        .join(' ')
    : ''

  const retry = (): void => {
    void window.fancytube.browser.navigate(viewKey, retryUrl)
  }

  return (
    <section className="embedded-frame" aria-label={label}>
      <div
        className={`embedded-frame__progress ${loading ? 'embedded-frame__progress--active' : ''}`}
        aria-hidden="true"
      />

      <div className="embedded-frame__host" ref={hostRef}>
        {!state ? (
          <div className="embedded-frame__boot" role="status">
            <Loader2 className="spin" size={22} aria-hidden="true" />
            <span>{t('browser.loading')}</span>
          </div>
        ) : null}

        {failed ? (
          <div className="embedded-frame__overlay" role="alert">
            <span className="embedded-frame__overlay-icon" aria-hidden="true">
              <WifiOff size={26} />
            </span>
            <h2>{t('browser.failedTitle')}</h2>
            <p>{t('browser.failedBody')}</p>
            {errorDetail ? (
              <code className="embedded-frame__overlay-code">{errorDetail}</code>
            ) : null}
            <button type="button" className="btn btn--accent" onClick={retry}>
              <RotateCw size={15} aria-hidden="true" />
              <span>{t('common.retry')}</span>
            </button>
          </div>
        ) : null}
      </div>
    </section>
  )
}
