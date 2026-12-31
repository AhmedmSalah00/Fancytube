import type { JSX } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Check,
  CircleAlert,
  ExternalLink,
  Globe,
  Info,
  LoaderCircle,
  RefreshCw,
  Sparkles
} from 'lucide-react'
import fancytubeIcon from '@assets/fancytube.png'
import { ToggleSwitch } from '@renderer/components/ToggleSwitch'
import { useAppStore } from '@renderer/store/appStore'

export function AboutSettings(): JSX.Element {
  const { t } = useTranslation()
  const appInfo = useAppStore((state) => state.appInfo)
  const settings = useAppStore((state) => state.settings)
  const update = useAppStore((state) => state.update)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const checkForUpdates = useAppStore((state) => state.checkForUpdates)

  if (!appInfo || !settings) return <></>

  const { checking, result } = update
  const version = appInfo.version

  let statusIcon: JSX.Element
  let statusText: string
  let statusTone: 'neutral' | 'success' | 'warning' | 'danger' = 'neutral'
  let releaseUrl: string | undefined

  if (checking) {
    statusIcon = <LoaderCircle size={18} className="spin" aria-hidden="true" />
    statusText = t('settings.about.checking')
  } else if (!result) {
    statusIcon = <Info size={18} aria-hidden="true" />
    statusText = t('settings.about.idle')
  } else {
    releaseUrl = result.releaseUrl
    switch (result.status) {
      case 'up-to-date':
        statusIcon = <Check size={18} aria-hidden="true" />
        statusText = t('settings.about.upToDate')
        statusTone = 'success'
        break
      case 'update-available':
        statusIcon = <Sparkles size={18} aria-hidden="true" />
        statusText = t('settings.about.updateAvailable', { version: result.latestVersion ?? '' })
        statusTone = 'warning'
        break
      case 'no-releases':
        statusIcon = <Info size={18} aria-hidden="true" />
        statusText = t('settings.about.noReleases')
        break
      default:
        statusIcon = <CircleAlert size={18} aria-hidden="true" />
        statusText = t('settings.about.error')
        statusTone = 'danger'
        break
    }
  }

  const openRepository = (): void => {
    void window.fancytube.openExternal(appInfo.repositoryUrl)
  }

  const openRelease = (): void => {
    if (releaseUrl) void window.fancytube.openExternal(releaseUrl)
  }

  const toggleAutoCheck = (next: boolean): void => {
    void updateSettings({ autoCheckUpdates: next })
    if (next && !result && !checking) {
      void checkForUpdates()
    }
  }

  return (
    <section className="settings-section" aria-labelledby="settings-about-heading">
      <header className="settings-section__header">
        <h2 id="settings-about-heading">{t('settings.about.heading')}</h2>
      </header>

      <div className="about-card">
        <div className="about-app">
          <img className="about-app__icon" src={fancytubeIcon} alt="" draggable={false} />
          <div className="about-app__copy">
            <h3>{t('settings.about.version', { version })}</h3>
            <div className="about-app__meta">
              <span className="version-pill">
                {t('settings.about.currentVersion', { version })}
              </span>
              {!appInfo.isPackaged ? (
                <span className="pill pill--amber">{t('settings.about.devBuild')}</span>
              ) : null}
            </div>
          </div>
        </div>

        <button type="button" className="link-tile" onClick={openRepository}>
          <span className="link-tile__icon" aria-hidden="true">
            <Globe size={20} />
          </span>
          <span className="link-tile__copy">
            <span className="link-tile__title">{t('settings.about.website')}</span>
            <span className="link-tile__hint">{t('settings.about.websiteHint')}</span>
          </span>
          <ExternalLink size={17} className="link-tile__arrow" aria-hidden="true" />
        </button>
      </div>

      <div className="about-updates">
        <div className="about-updates__header">
          <h3>{t('settings.about.updateHeading')}</h3>
        </div>

        <div
          className={`update-status update-status--${statusTone}`}
          role="status"
          aria-live="polite"
        >
          <span className="update-status__icon">{statusIcon}</span>
          <span className="update-status__text">{statusText}</span>
          <span className="version-pill update-status__version">
            {t('settings.about.currentVersion', { version })}
          </span>
        </div>

        <div className="toggle-row toggle-row--compact">
          <div className="toggle-row__copy">
            <h3>{t('settings.about.autoCheck')}</h3>
          </div>
          <div className="toggle-row__control">
            <span className="toggle-row__state">
              {settings.autoCheckUpdates ? t('common.on') : t('common.off')}
            </span>
            <ToggleSwitch
              checked={settings.autoCheckUpdates}
              onChange={toggleAutoCheck}
              label={t('settings.about.autoCheck')}
            />
          </div>
        </div>

        <div className="about-updates__actions">
          <button
            type="button"
            className="btn btn--accent"
            onClick={() => void checkForUpdates()}
            disabled={checking}
          >
            <RefreshCw size={17} className={checking ? 'spin' : undefined} aria-hidden="true" />
            <span>{checking ? t('settings.about.checkingButton') : t('settings.about.check')}</span>
          </button>

          {!checking && result?.status === 'update-available' && releaseUrl ? (
            <button type="button" className="btn btn--ghost" onClick={openRelease}>
              <span>{t('settings.about.viewRelease')}</span>
              <ExternalLink size={16} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </section>
  )
}
