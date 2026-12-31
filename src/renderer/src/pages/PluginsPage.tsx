import { useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Puzzle, ShieldCheck } from 'lucide-react'
import pluginsIcon from '@assets/plugins.png'
import { PageHeader } from '@renderer/components/PageHeader'

type PluginSection = 'adblocker' | 'installed'

export function PluginsPage(): JSX.Element {
  const { t } = useTranslation()
  const [section, setSection] = useState<PluginSection>('adblocker')

  const isAdblocker = section === 'adblocker'

  return (
    <div className="page page--plugins">
      <PageHeader icon={pluginsIcon} title={t('plugins.title')} />

      <div className="split-page">
        <nav className="split-nav" aria-label={t('plugins.navAria')}>
          <button
            type="button"
            className={`split-nav__item ${isAdblocker ? 'split-nav__item--active' : ''}`}
            aria-current={isAdblocker ? 'page' : undefined}
            onClick={() => setSection('adblocker')}
          >
            <ShieldCheck size={18} aria-hidden="true" />
            <span>{t('plugins.adblocker')}</span>
          </button>
          <button
            type="button"
            className={`split-nav__item ${!isAdblocker ? 'split-nav__item--active' : ''}`}
            aria-current={!isAdblocker ? 'page' : undefined}
            onClick={() => setSection('installed')}
          >
            <Puzzle size={18} aria-hidden="true" />
            <span>{t('plugins.installed')}</span>
          </button>
        </nav>

        <div className="split-page__divider" aria-hidden="true" />

        <div className="split-page__content">
          <div className="empty-state empty-state--plugins">
            <span
              className={`empty-state__art ${
                isAdblocker ? 'empty-state__art--green' : 'empty-state__art--brand'
              }`}
              aria-hidden="true"
            >
              {isAdblocker ? <ShieldCheck size={36} /> : <Puzzle size={34} />}
            </span>
            <span className="pill pill--amber">{t('plugins.badge')}</span>
            <h2>{isAdblocker ? t('plugins.devTitle') : t('plugins.installed')}</h2>
            <p>{t('plugins.devBody')}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
