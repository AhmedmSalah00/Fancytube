import { useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Download } from 'lucide-react'
import downloadsIcon from '@assets/downloads.png'
import { PageHeader } from '@renderer/components/PageHeader'

type DownloadTab = 'progress' | 'downloaded'

export function DownloadsPage(): JSX.Element {
  const { t } = useTranslation()
  const [tab, setTab] = useState<DownloadTab>('progress')

  return (
    <div className="page page--downloads">
      <PageHeader icon={downloadsIcon} title={t('downloads.title')} />

      <div className="page-tabs" role="tablist" aria-label={t('downloads.tabsAria')}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'progress'}
          className={`page-tab ${tab === 'progress' ? 'page-tab--active' : ''}`}
          onClick={() => setTab('progress')}
        >
          {t('downloads.inProgress')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'downloaded'}
          className={`page-tab ${tab === 'downloaded' ? 'page-tab--active' : ''}`}
          onClick={() => setTab('downloaded')}
        >
          {t('downloads.downloaded')}
        </button>
      </div>

      <div className="page__body page__body--center" role="tabpanel">
        <div className="empty-state empty-state--downloads">
          <span className="empty-state__art empty-state__art--amber" aria-hidden="true">
            <Download size={34} />
          </span>
          <span className="pill pill--amber">{t('downloads.badge')}</span>
          <h2>{t('downloads.emptyTitle')}</h2>
          <p>{t('downloads.emptyBody')}</p>
        </div>
      </div>
    </div>
  )
}
