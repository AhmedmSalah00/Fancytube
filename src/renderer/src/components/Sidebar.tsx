import { useEffect, useRef, useState, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Moon, Sun } from 'lucide-react'
import downloadsIcon from '@assets/downloads.png'
import homeIcon from '@assets/home.png'
import pluginsIcon from '@assets/plugins.png'
import playerIcon from '@assets/player.png'
import settingsIcon from '@assets/settings.png'
import themeIcon from '@assets/theme.png'
import type { Route } from '@shared/types'
import { useAppStore } from '@renderer/store/appStore'

interface NavItem {
  route: Route
  labelKey: string
  icon: string
}

const PRIMARY_ITEMS: NavItem[] = [
  { route: 'play', labelKey: 'nav.play', icon: playerIcon },
  { route: 'downloads', labelKey: 'nav.downloads', icon: downloadsIcon },
  { route: 'plugins', labelKey: 'nav.plugins', icon: pluginsIcon },
  { route: 'settings', labelKey: 'nav.settings', icon: settingsIcon },
  { route: 'player', labelKey: 'nav.player', icon: playerIcon }
]

export function Sidebar(): JSX.Element {
  const { t } = useTranslation()
  const route = useAppStore((state) => state.route)
  const navigate = useAppStore((state) => state.navigate)
  const theme = useAppStore((state) => state.settings?.theme ?? 'dark')
  const updateSettings = useAppStore((state) => state.updateSettings)

  const [themeMenuOpen, setThemeMenuOpen] = useState(false)
  const themeAreaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!themeMenuOpen) return

    const onPointerDown = (event: PointerEvent): void => {
      if (!themeAreaRef.current?.contains(event.target as Node)) {
        setThemeMenuOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setThemeMenuOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [themeMenuOpen])

  const chooseTheme = (value: 'dark' | 'light'): void => {
    void updateSettings({ theme: value })
    setThemeMenuOpen(false)
  }

  const goHome = (): void => {
    navigate('home')
  }

  return (
    <nav className="sidebar" aria-label={t('nav.primaryAria')}>
      <div className="sidebar__top">
        <button
          type="button"
          className={`nav-item ${route === 'home' ? 'nav-item--active' : ''}`}
          onClick={goHome}
          aria-current={route === 'home' ? 'page' : undefined}
        >
          <span className="nav-item__icon-wrap">
            <img className="nav-item__icon" src={homeIcon} alt="" draggable={false} />
          </span>
          <span className="nav-item__label">{t('nav.home')}</span>
        </button>
      </div>

      <div className="sidebar__main">
        {PRIMARY_ITEMS.map((item) => {
          const active = route === item.route
          return (
            <button
              key={item.route}
              type="button"
              className={`nav-item ${active ? 'nav-item--active' : ''}`}
              onClick={() => navigate(item.route)}
              aria-current={active ? 'page' : undefined}
            >
              <span className="nav-item__icon-wrap">
                <img className="nav-item__icon" src={item.icon} alt="" draggable={false} />
              </span>
              <span className="nav-item__label">{t(item.labelKey)}</span>
            </button>
          )
        })}
      </div>

      <div className="sidebar__bottom" ref={themeAreaRef}>
        {themeMenuOpen ? (
          <div className="theme-menu" role="dialog" aria-label={t('nav.themeMenuTitle')}>
            <p className="theme-menu__title">{t('nav.themeMenuTitle')}</p>
            <button
              type="button"
              className={`theme-menu__option ${theme === 'dark' ? 'is-selected' : ''}`}
              onClick={() => chooseTheme('dark')}
            >
              <Moon size={16} aria-hidden="true" />
              <span>{t('nav.themeDark')}</span>
              {theme === 'dark' ? (
                <Check size={15} className="theme-menu__check" aria-hidden="true" />
              ) : null}
            </button>
            <button
              type="button"
              className={`theme-menu__option ${theme === 'light' ? 'is-selected' : ''}`}
              onClick={() => chooseTheme('light')}
            >
              <Sun size={16} aria-hidden="true" />
              <span>{t('nav.themeLight')}</span>
              {theme === 'light' ? (
                <Check size={15} className="theme-menu__check" aria-hidden="true" />
              ) : null}
            </button>
          </div>
        ) : null}

        <button
          type="button"
          className="nav-item nav-item--theme"
          onClick={() => setThemeMenuOpen((open) => !open)}
          aria-haspopup="dialog"
          aria-expanded={themeMenuOpen}
        >
          <span className="nav-item__icon-wrap">
            <img className="nav-item__icon" src={themeIcon} alt="" draggable={false} />
          </span>
          <span className="nav-item__label">{t('nav.theme')}</span>
        </button>
      </div>
    </nav>
  )
}
