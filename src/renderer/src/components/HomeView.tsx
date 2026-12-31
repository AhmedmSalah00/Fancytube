import { useCallback, useEffect, useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { isWebProvider, providerSearchUrl, type EmbeddedKey } from '@shared/browse'
import type { MediaCard } from '@shared/providers/types'
import type { HomeTab } from '@shared/types'
import { useAppStore } from '@renderer/store/appStore'
import { Brand } from './Brand'
import { EmbeddedFrame } from './EmbeddedFrame'
import { ScopeTabs } from './ScopeTabs'
import { SearchForm, type SubmittedSearch } from './SearchForm'
import { SearchResults } from './SearchResults'
import { WebBrowserPane } from './WebBrowserPane'

const TABS: ReadonlyArray<{ id: HomeTab; labelKey: string }> = [
  { id: 'search', labelKey: 'tabs.search' },
  { id: 'youtube', labelKey: 'tabs.youtube' },
  { id: 'music', labelKey: 'tabs.music' },
  { id: 'player', labelKey: 'tabs.player' }
]]

const SITE_LABEL_KEYS: Record<EmbeddedKey, string> = {
  youtube: 'browser.site.youtube',
  music: 'browser.site.music',
  google: 'browser.site.google',
  tiktok: 'browser.site.tiktok',
  facebook: 'browser.site.facebook',
  instagram: 'browser.site.instagram',
  web: 'browser.site.web'
}

interface ToastState {
  id: number
  message: string
}

export function HomeView(): JSX.Element {
  const { t } = useTranslation()

  const tab = useAppStore((state) => state.homeTab)
  const setHomeTab = useAppStore((state) => state.setHomeTab)
  const searchQuery = useAppStore((state) => state.searchQuery)
  const searchScope = useAppStore((state) => state.searchScope)
  const searchStatus = useAppStore((state) => state.searchStatus)
  const browserTarget = useAppStore((state) => state.browserTarget)
  const setSearchScope = useAppStore((state) => state.setSearchScope)
  const submitQuery = useAppStore((state) => state.submitQuery)
  const submitToProvider = useAppStore((state) => state.submitToProvider)
  const openInBrowser = useAppStore((state) => state.openInBrowser)
  const leaveBrowser = useAppStore((state) => state.leaveBrowser)
  const setEmbeddedState = useAppStore((state) => state.setEmbeddedState)
  const setPendingDownload = useAppStore((state) => state.setPendingDownload)

  const [toast, setToast] = useState<ToastState | null>(null)

  const notify = useCallback((message: string): void => {
    setToast({ id: Date.now(), message })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  // Native view events and download-button clicks arrive on the main bridge.
  useEffect(() => {
    const browser = window.fancytube.browser
    const offState = browser.onState((state) => setEmbeddedState(state))
    const offDownload = browser.onDownloadRequest((request) => {
      setPendingDownload(request)
      notify(t('home.downloadNext'))
    })
    return () => {
      offState()
      offDownload()
    }
  }, [notify, setEmbeddedState, setPendingDownload, t])

  const selectTab = (nextTab: HomeTab): void => {
    // If switching to Player, ensure download engine is ready
    if (nextTab === 'player' && !window.fancytube.download) {
      // Download engine not ready yet; defer
      setToast({ id: Date.now(), message: t('player.engineLoading') })
      return
    }
    if (nextTab === 'search' && tab === 'search') {
      leaveBrowser()
    } else if (nextTab !== tab) {
      setHomeTab(nextTab)
    }
    setToast(null)
  }

  const handleSearch = (parsed: SubmittedSearch): void => {
    if (parsed.kind === 'url') {
      openInBrowser(parsed.url)
      return
    }
    if (isWebProvider(searchScope)) {
      submitToProvider(parsed.query)
      return
    }
    submitQuery(parsed.query)
  }

  const queueDownload = (card: MediaCard): void => {
    let source = 'unknown'
    try {
      source = new URL(card.url).hostname.replace(/^www\./, '')
    } catch {
      // Keep the fallback source name.
    }
    setPendingDownload({ url: card.url, title: card.title, source, pageUrl: card.url })
    notify(t('home.downloadNext'))
  }

  const isIdle =
    tab === 'search' && searchStatus === 'idle' && !browserTarget && !isWebProvider(searchScope)

  return (
    <div className="home-view">
      <div className="top-tabs" role="tablist" aria-label={t('tabs.aria')}>
        {TABS.map((item) => {
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`home-tab-${item.id}`}
              aria-selected={active}
              aria-controls="home-tabpanel"
              className={`top-tab ${active ? 'top-tab--active' : ''}`}
              onClick={() => selectTab(item.id)}
            >
              {t(item.labelKey)}
            </button>
          )
        })}
      </div>

      <div
        id="home-tabpanel"
        className="home-view__content"
        role="tabpanel"
        aria-labelledby={`home-tab-${tab}`}
      >
        {tab === 'search' ? (
          isIdle ? (
            <section className="search-stage" aria-label={t('tabs.search')}>
              <div className="search-stage__glow search-stage__glow--one" aria-hidden="true" />
              <div className="search-stage__glow search-stage__glow--two" aria-hidden="true" />

              <div className="search-stage__inner">
                <Brand size="hero" className="search-stage__brand" />
                <SearchForm variant="hero" onSubmit={handleSearch} />
              </div>
            </section>
          ) : (
            <section className="search-pane" aria-label={t('tabs.search')}>
              <div className="search-pane__top">
                <SearchForm variant="compact" onSubmit={handleSearch} />
                <ScopeTabs scope={searchScope} onChange={setSearchScope} />
              </div>

              <div className="search-pane__body">
                {browserTarget ? (
                  <WebBrowserPane
                    viewKey="web"
                    url={browserTarget.url}
                    nonce={browserTarget.nonce}
                    label={t(SITE_LABEL_KEYS.web)}
                    backToResults
                  />
                ) : isWebProvider(searchScope) ? (
                  <WebBrowserPane
                    key={searchScope}
                    viewKey={searchScope}
                    url={searchQuery ? providerSearchUrl(searchScope, searchQuery) : undefined}
                    label={t(SITE_LABEL_KEYS[searchScope])}
                  />
                ) : (
                  <SearchResults onDownload={queueDownload} />
                )}
              </div>
            </section>
          )
        ) : (
          <EmbeddedFrame key={tab} viewKey={tab} label={t(SITE_LABEL_KEYS[tab])} />
        )}
      </div>

      {toast ? (
        <div key={toast.id} className="toast" role="status" aria-live="polite">
          {toast.message}
        </div>
      ) : null}
    </div>
  )
}
