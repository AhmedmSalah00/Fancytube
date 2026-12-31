import type { JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { ToggleSwitch } from '@renderer/components/ToggleSwitch'
import { useAppStore } from '@renderer/store/appStore'

export function NotificationSettings(): JSX.Element {
  const { t } = useTranslation()
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)

  if (!settings) return <></>

  return (
    <section className="settings-section" aria-labelledby="settings-notifications-heading">
      <header className="settings-section__header">
        <h2 id="settings-notifications-heading">{t('settings.notifications.heading')}</h2>
        <p>{t('settings.notifications.desc')}</p>
      </header>

      <div className="toggle-row">
        <div className="toggle-row__copy">
          <h3>{t('settings.notifications.progressTitle')}</h3>
          <p>{t('settings.notifications.progressDesc')}</p>
        </div>
        <div className="toggle-row__control">
          <span className="toggle-row__state">
            {settings.notifyProgress ? t('common.on') : t('common.off')}
          </span>
          <ToggleSwitch
            checked={settings.notifyProgress}
            onChange={(next) => void updateSettings({ notifyProgress: next })}
            label={t('settings.notifications.progressTitle')}
          />
        </div>
      </div>

      <div className="toggle-row">
        <div className="toggle-row__copy">
          <h3>{t('settings.notifications.completeTitle')}</h3>
          <p>{t('settings.notifications.completeDesc')}</p>
        </div>
        <div className="toggle-row__control">
          <span className="toggle-row__state">
            {settings.notifyComplete ? t('common.on') : t('common.off')}
          </span>
          <ToggleSwitch
            checked={settings.notifyComplete}
            onChange={(next) => void updateSettings({ notifyComplete: next })}
            label={t('settings.notifications.completeTitle')}
          />
        </div>
      </div>
    </section>
  )
}
