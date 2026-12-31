import type { ComponentType, JSX } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bell,
  ChevronRight,
  HardDriveDownload,
  Info,
  Languages,
  Palette,
  ShieldCheck
} from 'lucide-react'
import settingsIcon from '@assets/settings.png'
import type { SettingsSection } from '@shared/types'
import { useAppStore } from '@renderer/store/appStore'
import { AboutSettings } from './settings/AboutSettings'
import { DownloadSettings } from './settings/DownloadSettings'
import { LanguageSettings } from './settings/LanguageSettings'
import { NotificationSettings } from './settings/NotificationSettings'
import { ThemeSettings } from './settings/ThemeSettings'
import { VaultSettings } from './settings/VaultSettings'

interface SectionDefinition {
  id: SettingsSection
  labelKey: string
  Icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>
  Component: ComponentType
}

const SECTIONS: SectionDefinition[] = [
  {
    id: 'download',
    labelKey: 'settings.nav.download',
    Icon: HardDriveDownload,
    Component: DownloadSettings
  },
  {
    id: 'notifications',
    labelKey: 'settings.nav.notifications',
    Icon: Bell,
    Component: NotificationSettings
  },
  { id: 'theme', labelKey: 'settings.nav.theme', Icon: Palette, Component: ThemeSettings },
  { id: 'vault', labelKey: 'settings.nav.vault', Icon: ShieldCheck, Component: VaultSettings },
  {
    id: 'language',
    labelKey: 'settings.nav.language',
    Icon: Languages,
    Component: LanguageSettings
  },
  { id: 'about', labelKey: 'settings.nav.about', Icon: Info, Component: AboutSettings }
]

export function SettingsPage(): JSX.Element {
  const { t } = useTranslation()
  const activeSection = useAppStore((state) => state.settingsSection)
  const setSettingsSection = useAppStore((state) => state.setSettingsSection)

  const active = SECTIONS.find((section) => section.id === activeSection) ?? SECTIONS[0]
  const ActiveComponent = active?.Component ?? DownloadSettings

  return (
    <div className="settings-page">
      <header className="settings-page__header">
        <div className="settings-page__title">
          <span className="settings-page__icon" aria-hidden="true">
            <img src={settingsIcon} alt="" draggable={false} />
          </span>
          <h1>{t('settings.title')}</h1>
        </div>
        <span className="settings-page__autosave">
          <span className="settings-page__autosave-dot" aria-hidden="true" />
          {t('settings.savedNote')}
        </span>
      </header>

      <div className="settings-page__layout">
        <nav className="settings-nav" aria-label={t('settings.navAria')}>
          {SECTIONS.map(({ id, labelKey, Icon }) => {
            const selected = activeSection === id
            return (
              <button
                key={id}
                type="button"
                className={`settings-nav__item ${selected ? 'settings-nav__item--active' : ''}`}
                aria-current={selected ? 'page' : undefined}
                onClick={() => setSettingsSection(id)}
              >
                <span className="settings-nav__icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <span className="settings-nav__label">{t(labelKey)}</span>
                <ChevronRight
                  size={18}
                  className={`settings-nav__chevron rtl-flip ${selected ? 'is-visible' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )
          })}
        </nav>

        <div className="settings-page__divider" aria-hidden="true" />

        <div className="settings-page__content" key={activeSection}>
          <ActiveComponent />
        </div>
      </div>
    </div>
  )
}
