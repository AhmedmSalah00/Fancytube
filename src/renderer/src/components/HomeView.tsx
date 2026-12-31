import { useEffect, useRef, useState, type FormEvent, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Clapperboard, Music2, Search, X } from 'lucide-react'
import { classifySearchInput } from '@shared/search'
import type { HomeTab } from '@shared/types'
import { useAppStore } from '@renderer/store/appStore'
import { Brand } from './Brand'

const TABS: ReadonlyArray<{ id: HomeTab; labelKey: string }> = [
  { id: 'search', labelKey: 'tabs.search' },
  { id: 'youtube', labelKey: 'tabs.youtube' },
  { id: 'music', labelKey: 'tabs.music' }
]

interface ToastState {
  id: number
  message: string
}

export function HomeView(): JSX.Element {
  const { t } = useTranslation()
  const tab = useAppStore((state) => state.homeTab)
  const setHomeTab = useAppStore((state) => state.setHomeTab)

  const [query, setQuery] = useState('')
  const [emptyHint, setEmptyHint] = useState(false)
  const [shaking, setShaking] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!shaking) return
    const timer = window.setTimeout(() => setShaking(false), 460)
    return () => window.clearTimeout(timer)
  }, [shaking])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const selectTab = (nextTab: HomeTab): void => {
    setHomeTab(nextTab)
    setToast(null)
    setShaking(false)
  }

  const notification = (message: string): void => {
    setToast({ id: Date.now(), message })
  }

  const submitSearch = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const parsed = classifySearchInput(query)

    if (parsed.kind === 'empty') {
      setEmptyHint(true)
      setShaking(true)
      inputRef.current?.focus()
      return
    }

    setEmptyHint(false)
    notification(parsed.kind === 'url' ? t('home.browserNext') : t('home.searchNext'))
  }

  const clearSearch = (): void => {
    setQuery('')
    setEmptyHint(false)
    inputRef.current?.focus()
  }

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
          <section className="search-stage" aria-label={t('tabs.search')}>
            <div className="search-stage__glow search-stage__glow--one" aria-hidden="true" />
            <div className="search-stage__glow search-stage__glow--two" aria-hidden="true" />

            <div className="search-stage__inner">
              <Brand size="hero" className="search-stage__brand" />

              <form
                className={`search-bar ${emptyHint ? 'search-bar--invalid' : ''} ${
                  shaking ? 'search-bar--shake' : ''
                }`}
                role="search"
                onSubmit={submitSearch}
                noValidate
              >
                <Search className="search-bar__leading" size={22} aria-hidden="true" />
                <input
                  ref={inputRef}
                  className="search-bar__input"
                  type="text"
                  inputMode="search"
                  autoComplete="off"
                  spellCheck={false}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value)
                    if (emptyHint && event.target.value.trim().length > 0) setEmptyHint(false)
                  }}
                  placeholder={emptyHint ? t('home.emptyHint') : t('home.searchPlaceholder')}
                  aria-label={t('home.searchAria')}
                  aria-invalid={emptyHint || undefined}
                />
                {query.length > 0 ? (
                  <button
                    type="button"
                    className="search-bar__clear"
                    onClick={clearSearch}
                    aria-label={t('home.clearAria')}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                ) : null}
                <button
                  type="submit"
                  className="search-bar__submit"
                  aria-label={t('home.submitAria')}
                >
                  <Search size={23} strokeWidth={2.8} aria-hidden="true" />
                </button>
              </form>

              {emptyHint ? (
                <span className="sr-only" role="alert">
                  {t('home.emptyHint')}
                </span>
              ) : null}
            </div>
          </section>
        ) : (
          <section
            className="site-placeholder"
            aria-label={tab === 'youtube' ? t('tabs.youtube') : t('tabs.music')}
          >
            <div
              className={`site-placeholder__icon site-placeholder__icon--${tab}`}
              aria-hidden="true"
            >
              {tab === 'youtube' ? <Clapperboard size={36} /> : <Music2 size={36} />}
            </div>
            <span className="pill pill--amber">{t('home.comingNext')}</span>
            <h1 className="site-placeholder__title">
              {tab === 'youtube' ? t('tabs.youtube') : t('tabs.music')}
            </h1>
            <p className="site-placeholder__body">
              {tab === 'youtube' ? t('home.youtubeBody') : t('home.musicBody')}
            </p>
          </section>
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
