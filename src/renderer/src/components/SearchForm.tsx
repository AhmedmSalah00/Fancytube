import { useEffect, useRef, useState, type FormEvent, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Search, X } from 'lucide-react'
import { classifySearchInput, type SearchInput } from '@shared/search'
import { useAppStore } from '@renderer/store/appStore'

export type SubmittedSearch = Exclude<SearchInput, { kind: 'empty' }>

interface SearchFormProps {
  variant: 'hero' | 'compact'
  onSubmit: (parsed: SubmittedSearch) => void
}

/**
 * Shared search bar used by the Home hero and by the compact header above
 * search results. Empty input shows an inline hint and shakes the bar; a URL
 * is passed through as a URL; anything else becomes a query.
 */
export function SearchForm({ variant, onSubmit }: SearchFormProps): JSX.Element {
  const { t } = useTranslation()
  const query = useAppStore((state) => state.searchInput)
  const setSearchInput = useAppStore((state) => state.setSearchInput)

  const [emptyHint, setEmptyHint] = useState(false)
  const [shaking, setShaking] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!shaking) return
    const timer = window.setTimeout(() => setShaking(false), 460)
    return () => window.clearTimeout(timer)
  }, [shaking])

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
    onSubmit(parsed)
  }

  const clearSearch = (): void => {
    setSearchInput('')
    setEmptyHint(false)
    inputRef.current?.focus()
  }

  const compact = variant === 'compact'

  return (
    <>
      <form
        className={`search-bar search-bar--${variant} ${emptyHint ? 'search-bar--invalid' : ''} ${
          shaking ? 'search-bar--shake' : ''
        }`}
        role="search"
        onSubmit={submitSearch}
        noValidate
      >
        <Search className="search-bar__leading" size={compact ? 18 : 22} aria-hidden="true" />
        <input
          ref={inputRef}
          className="search-bar__input"
          type="text"
          inputMode="search"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => {
            setSearchInput(event.target.value)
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
            <X size={compact ? 16 : 18} aria-hidden="true" />
          </button>
        ) : null}
        <button type="submit" className="search-bar__submit" aria-label={t('home.submitAria')}>
          <Search size={compact ? 18 : 23} strokeWidth={2.8} aria-hidden="true" />
        </button>
      </form>

      {emptyHint ? (
        <span className="sr-only" role="alert">
          {t('home.emptyHint')}
        </span>
      ) : null}
    </>
  )
}
