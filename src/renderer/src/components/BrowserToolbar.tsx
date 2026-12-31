import { useEffect, useRef, useState, type FormEvent, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  Loader2,
  RotateCw,
  TriangleAlert,
  X
} from 'lucide-react'
import {
  isHttpUrl,
  isWebProvider,
  normalizeBrowserInput,
  providerSearchUrl,
  type EmbeddedKey,
  type EmbeddedState
} from '@shared/browse'
import { classifySearchInput } from '@shared/search'

/** Resolves address-bar text for the `web` view or a provider tab. */
function resolveAddress(viewKey: EmbeddedKey, raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  if (isWebProvider(viewKey)) {
    const parsed = classifySearchInput(trimmed)
    if (parsed.kind === 'url') return parsed.url
    if (parsed.kind === 'query') return providerSearchUrl(viewKey, parsed.query)
    return null
  }

  return normalizeBrowserInput(trimmed)
}

interface BrowserToolbarProps {
  viewKey: EmbeddedKey
  state: EmbeddedState | null
  /** URL shown before the view reports its first state. */
  fallbackUrl: string
  onBackToSearch?: () => void
}

/** Address bar and navigation controls for the embedded browser views. */
export function BrowserToolbar({
  viewKey,
  state,
  fallbackUrl,
  onBackToSearch
}: BrowserToolbarProps): JSX.Element {
  const { t } = useTranslation()
  const browser = window.fancytube.browser
  const inputRef = useRef<HTMLInputElement>(null)
  const focusedRef = useRef(false)

  const liveUrl = state?.url && state.url.length > 0 ? state.url : fallbackUrl
  const [address, setAddress] = useState(liveUrl)

  useEffect(() => {
    if (!focusedRef.current) setAddress(liveUrl)
  }, [liveUrl, viewKey])

  const submitAddress = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const target = resolveAddress(viewKey, address)
    if (!target) return
    setAddress(target)
    focusedRef.current = false
    inputRef.current?.blur()
    void browser.navigate(viewKey, target)
  }

  const typedTarget = resolveAddress(viewKey, address)
  const externalTarget = typedTarget ?? (isHttpUrl(state?.url) ? state.url : null)
  const loading = state?.isLoading ?? false
  const failed = state?.failed ?? false

  return (
    <div className="browser-toolbar" role="toolbar" aria-label={t('browser.aria')}>
      {onBackToSearch ? (
        <button
          type="button"
          className="browser-toolbar__back"
          onClick={onBackToSearch}
          aria-label={t('browser.backToSearch')}
          title={t('browser.backToSearch')}
        >
          <ArrowLeft className="rtl-flip" size={16} aria-hidden="true" />
          <span className="browser-toolbar__back-label">{t('browser.backToSearch')}</span>
        </button>
      ) : null}

      <div className="browser-toolbar__nav">
        <button
          type="button"
          className="browser-toolbar__button"
          disabled={!state?.canGoBack}
          onClick={() => void browser.goBack(viewKey)}
          aria-label={t('browser.back')}
          title={t('browser.back')}
        >
          <ArrowLeft className="rtl-flip" size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="browser-toolbar__button"
          disabled={!state?.canGoForward}
          onClick={() => void browser.goForward(viewKey)}
          aria-label={t('browser.forward')}
          title={t('browser.forward')}
        >
          <ArrowRight className="rtl-flip" size={18} aria-hidden="true" />
        </button>
      </div>

      <form className="browser-toolbar__form" onSubmit={submitAddress} noValidate>
        <div className="browser-toolbar__address">
          {loading ? (
            <Loader2 className="spin" size={14} aria-hidden="true" />
          ) : failed ? (
            <TriangleAlert size={14} aria-hidden="true" />
          ) : (
            <Globe size={14} aria-hidden="true" />
          )}
          <input
            ref={inputRef}
            className="browser-toolbar__input"
            type="text"
            value={address}
            dir="ltr"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder={t('browser.addressPlaceholder')}
            aria-label={t('browser.addressAria')}
            onFocus={() => {
              focusedRef.current = true
            }}
            onBlur={() => {
              focusedRef.current = false
            }}
            onChange={(event) => setAddress(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setAddress(liveUrl)
                focusedRef.current = false
                inputRef.current?.blur()
              }
            }}
          />
        </div>
      </form>

      <button
        type="button"
        className="browser-toolbar__button"
        onClick={() => {
          if (loading) void browser.stop(viewKey)
          else void browser.reload(viewKey)
        }}
        disabled={!state}
        aria-label={loading ? t('browser.stop') : t('browser.reload')}
        title={loading ? t('browser.stop') : t('browser.reload')}
      >
        {loading ? <X size={18} aria-hidden="true" /> : <RotateCw size={16} aria-hidden="true" />}
      </button>

      <button
        type="button"
        className="browser-toolbar__button"
        disabled={!externalTarget}
        onClick={() => {
          if (externalTarget) void window.fancytube.openExternal(externalTarget)
        }}
        aria-label={t('browser.openExternal')}
        title={t('browser.openExternal')}
      >
        <ExternalLink size={16} aria-hidden="true" />
      </button>
    </div>
  )
}
