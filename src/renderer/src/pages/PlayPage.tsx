import type { JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Play } from 'lucide-react'
import playerIcon from '@assets/player.png'
import { PageHeader } from '@renderer/components/PageHeader'

export function PlayPage(): JSX.Element {
  const { t } = useTranslation()

  return (
    <div className="page page--play">
      <PageHeader icon={playerIcon} title={t('play.title')} subtitle={t('play.subtitle')} />

      <div className="page__body page__body--center">
        <div className="empty-state empty-state--play">
          <span className="empty-state__art empty-state__art--brand" aria-hidden="true">
            <Play size={36} fill="currentColor" strokeWidth={1.5} />
          </span>
          <span className="pill pill--amber">{t('play.badge')}</span>
          <h2>{t('play.emptyTitle')}</h2>
          <p>{t('play.emptyBody')}</p>
        </div>
      </div>
    </div>
  )
}
