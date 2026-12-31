import type { JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Monitor, Moon, Sun } from 'lucide-react'
import type { ThemePreference } from '@shared/types'
import { useAppStore } from '@renderer/store/appStore'

const OPTIONS: ReadonlyArray<{
  value: ThemePreference
  labelKey: string
  hintKey: string
  Icon: typeof Monitor
}> = [
  {
    value: 'system',
    labelKey: 'settings.theme.system',
    hintKey: 'settings.theme.systemHint',
    Icon: Monitor
  },
  {
    value: 'dark',
    labelKey: 'settings.theme.dark',
    hintKey: 'settings.theme.darkHint',
    Icon: Moon
  },
  {
    value: 'light',
    labelKey: 'settings.theme.light',
    hintKey: 'settings.theme.lightHint',
    Icon: Sun
  }
]

export function ThemeSettings(): JSX.Element {
  const { t } = useTranslation()
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)

  if (!settings) return <></>

  return (
    <section className="settings-section" aria-labelledby="settings-theme-heading">
      <header className="settings-section__header">
        <h2 id="settings-theme-heading">{t('settings.theme.heading')}</h2>
        <p>{t('settings.theme.desc')}</p>
      </header>

      <div className="radio-list" role="radiogroup" aria-labelledby="settings-theme-heading">
        {OPTIONS.map(({ value, labelKey, hintKey, Icon }) => {
          const selected = settings.theme === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`radio-option ${selected ? 'radio-option--selected' : ''}`}
              onClick={() => void updateSettings({ theme: value })}
            >
              <span className="radio-option__icon" aria-hidden="true">
                <Icon size={19} />
              </span>
              <span className="radio-option__copy">
                <span className="radio-option__label">{t(labelKey)}</span>
                <span className="radio-option__hint">{t(hintKey)}</span>
              </span>
              <span
                className={`radio-option__check ${selected ? 'is-checked' : ''}`}
                aria-hidden="true"
              >
                {selected ? <Check size={16} strokeWidth={3} /> : null}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
