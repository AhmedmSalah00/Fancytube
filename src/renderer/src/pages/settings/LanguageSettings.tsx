import type { JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Languages } from 'lucide-react'
import type { Language } from '@shared/types'
import { useAppStore } from '@renderer/store/appStore'

const OPTIONS: ReadonlyArray<{
  value: Language
  labelKey: string
  subKey: string
  badge: string
}> = [
  {
    value: 'en',
    labelKey: 'settings.language.english',
    subKey: 'settings.language.englishSub',
    badge: 'EN'
  },
  {
    value: 'ar',
    labelKey: 'settings.language.arabic',
    subKey: 'settings.language.arabicSub',
    badge: 'ع'
  }
]

export function LanguageSettings(): JSX.Element {
  const { t } = useTranslation()
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)

  if (!settings) return <></>

  return (
    <section className="settings-section" aria-labelledby="settings-language-heading">
      <header className="settings-section__header">
        <h2 id="settings-language-heading">{t('settings.language.heading')}</h2>
        <p>{t('settings.language.desc')}</p>
      </header>

      <div className="radio-list" role="radiogroup" aria-labelledby="settings-language-heading">
        {OPTIONS.map(({ value, labelKey, subKey, badge }) => {
          const selected = settings.language === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`radio-option ${selected ? 'radio-option--selected' : ''}`}
              onClick={() => void updateSettings({ language: value })}
            >
              <span className="radio-option__icon" aria-hidden="true">
                {value === 'en' ? <span className="lang-badge">EN</span> : <Languages size={20} />}
              </span>
              <span className="radio-option__copy">
                <span className="radio-option__label" dir={value === 'ar' ? 'rtl' : 'ltr'}>
                  {t(labelKey)}
                </span>
                <span className="radio-option__hint">
                  {t(subKey)} · {badge}
                </span>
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
