import { useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { FolderOpen, LockKeyhole, ShieldCheck } from 'lucide-react'

export function VaultSettings(): JSX.Element {
  const { t } = useTranslation()
  const [tab, setTab] = useState<'video' | 'music'>('video')

  return (
    <section className="settings-section" aria-labelledby="settings-vault-heading">
      <header className="settings-section__header settings-section__header--row">
        <div>
          <h2 id="settings-vault-heading">{t('settings.vault.heading')}</h2>
          <p>{t('settings.vault.tagline')}</p>
        </div>
        <span className="pill pill--amber">{t('settings.vault.badge')}</span>
      </header>

      <div className="vault-teaser">
        <div className="vault-teaser__tabs" role="tablist" aria-label={t('settings.vault.heading')}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'video'}
            className={`vault-tab ${tab === 'video' ? 'vault-tab--active' : ''}`}
            onClick={() => setTab('video')}
          >
            {t('settings.vault.video')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'music'}
            className={`vault-tab ${tab === 'music' ? 'vault-tab--active' : ''}`}
            onClick={() => setTab('music')}
          >
            {t('settings.vault.music')}
          </button>
        </div>

        <div className="vault-teaser__surface">
          <div className="vault-teaser__empty">
            <span className="vault-teaser__lock" aria-hidden="true">
              <LockKeyhole size={22} />
            </span>
            <h3>{t('settings.vault.devTitle')}</h3>
            <p>{t('settings.vault.devBody')}</p>
          </div>

          <div className="vault-teaser__actions">
            <button type="button" className="btn btn--soft" disabled>
              {t('settings.vault.showFiles')}
            </button>
            <div className="vault-teaser__actions-row">
              <button type="button" className="btn btn--soft" disabled>
                <FolderOpen size={17} aria-hidden="true" />
                {t('settings.vault.chooseFiles')}
              </button>
              <button type="button" className="btn btn--soft" disabled>
                <LockKeyhole size={16} aria-hidden="true" />
                {t('settings.vault.lock')}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="info-note">
        <ShieldCheck size={19} aria-hidden="true" />
        <p>{t('settings.vault.encryptionNote')}</p>
      </div>
    </section>
  )
}
