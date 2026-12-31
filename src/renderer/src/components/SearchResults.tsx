import type { JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { CircleAlert, Info, Loader2, RotateCw, SearchX } from 'lucide-react'
import { providerSearchUrl } from '@shared/browse'
import type { MediaCard as MediaCardModel } from '@shared/providers/types'
import { useAppStore } from '@renderer/store/appStore'
import { MediaCard } from './MediaCard'

const SKELETON_COUNT = 10

interface SearchResultsProps {
  onDownload: (card: MediaCardModel) => void
}

function SkeletonCard(): JSX.Element {
  return (
    <div className="media-card media-card--skeleton" aria-hidden="true">
      <span className="media-card__thumb media-card__thumb--skeleton" />
      <span className="media-card__body">
        <span className="skeleton-line skeleton-line--title" />
        <span className="skeleton-line skeleton-line--author" />
        <span className="skeleton-line skeleton-line--meta" />
      </span>
    </div>
  )
}

/** Native search results area: skeletons, cards, partial notice, empty and error states. */
export function SearchResults({ onDownload }: SearchResultsProps): JSX.Element {
  const { t } = useTranslation()
  const searchQuery = useAppStore((state) => state.searchQuery)
  const searchStatus = useAppStore((state) => state.searchStatus)
  const searchResults = useAppStore((state) => state.searchResults)
  const searchPartial = useAppStore((state) => state.searchPartial)
  const searchError = useAppStore((state) => state.searchError)
  const retrySearch = useAppStore((state) => state.retrySearch)
  const openInBrowser = useAppStore((state) => state.openInBrowser)

  if (searchStatus === 'idle' || searchStatus === 'loading') {
    return (
      <div className="search-results" aria-busy="true" aria-label={t('search.resultsAria')}>
        <p className="search-results__status" role="status">
          <Loader2 className="spin" size={16} aria-hidden="true" />
          <span>{t('search.searching')}</span>
        </p>
        <span className="sr-only">{t('search.loadingAria')}</span>
        <div className="results-grid" aria-hidden="true">
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      </div>
    )
  }

  if (searchStatus === 'error') {
    return (
      <div className="search-state" aria-label={t('search.resultsAria')}>
        <div className="empty-state" role="alert">
          <span className="empty-state__art empty-state__art--danger" aria-hidden="true">
            <CircleAlert size={34} />
          </span>
          <h2>{t('search.errorTitle')}</h2>
          <p>{t('search.errorBody')}</p>
          {searchError ? <code className="search-state__detail">{searchError}</code> : null}
          <div className="empty-state__actions">
            <button type="button" className="btn btn--accent" onClick={retrySearch}>
              <RotateCw size={15} aria-hidden="true" />
              <span>{t('common.retry')}</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (searchResults.length === 0) {
    return (
      <div className="search-state" aria-label={t('search.resultsAria')}>
        <div className="empty-state">
          <span className="empty-state__art empty-state__art--amber" aria-hidden="true">
            <SearchX size={34} />
          </span>
          <h2>{t('search.emptyTitle', { query: searchQuery })}</h2>
          <p>{t('search.emptyBody')}</p>
          <div className="empty-state__actions">
            <button
              type="button"
              className="btn btn--soft"
              onClick={() => openInBrowser(providerSearchUrl('google', searchQuery))}
            >
              <span>{t('search.openGoogle')}</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="search-results" aria-label={t('search.resultsAria')}>
      {searchPartial ? (
        <p className="search-notice" role="status">
          <Info size={15} aria-hidden="true" />
          <span>{t('search.partialNotice')}</span>
        </p>
      ) : null}

      <p className="search-results__status" aria-live="polite">
        {t('search.resultCount', { count: searchResults.length })}
      </p>

      <div className="results-grid">
        {searchResults.map((card) => (
          <MediaCard
            key={card.id}
            card={card}
            onOpen={(item) => openInBrowser(item.url)}
            onDownload={onDownload}
          />
        ))}
      </div>
    </div>
  )
}
