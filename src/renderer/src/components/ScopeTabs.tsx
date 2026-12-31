import type { JSX } from 'react'
import { useTranslation } from 'react-i18next'
import type { SearchScope } from '@shared/browse'

interface ScopeItem {
  id: SearchScope
  labelKey: string
  beta?: boolean
}

const SCOPES: readonly ScopeItem[] = [
  { id: 'all', labelKey: 'search.scope.all' },
  { id: 'google', labelKey: 'search.scope.google' },
  { id: 'tiktok', labelKey: 'search.scope.tiktok', beta: true },
  { id: 'facebook', labelKey: 'search.scope.facebook', beta: true },
  { id: 'instagram', labelKey: 'search.scope.instagram', beta: true },
  { id: 'playlists', labelKey: 'search.scope.playlists' },
  { id: 'channels', labelKey: 'search.scope.channels' }
]

interface ScopeTabsProps {
  scope: SearchScope
  onChange: (scope: SearchScope) => void
}

/**
 * Search source tabs from the Search mockup. YouTube + YouTube Music results
 * are native cards (All, Playlists, Channels); the social/web tabs open the
 * real site in the built-in browser and are marked Beta.
 */
export function ScopeTabs({ scope, onChange }: ScopeTabsProps): JSX.Element {
  const { t } = useTranslation()

  return (
    <div className="scope-tabs" role="tablist" aria-label={t('search.scopeAria')}>
      {SCOPES.map((item) => {
        const active = scope === item.id
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`scope-tab ${active ? 'scope-tab--active' : ''}`}
            onClick={() => onChange(item.id)}
          >
            <span className="scope-tab__label">{t(item.labelKey)}</span>
            {item.beta ? <span className="scope-tab__beta">{t('common.beta')}</span> : null}
          </button>
        )
      })}
    </div>
  )
}
