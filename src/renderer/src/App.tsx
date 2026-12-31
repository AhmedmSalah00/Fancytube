import { useEffect, type JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { CircleAlert } from 'lucide-react'
import { useSystemPrefersDark } from '@renderer/hooks/useSystemTheme'
import i18n from '@renderer/i18n'
import { resolveTheme } from '@renderer/lib/theme'
import { Brand } from '@renderer/components/Brand'
import { HomeView } from '@renderer/components/HomeView'
import { Sidebar } from '@renderer/components/Sidebar'
import { TitleBar } from '@renderer/components/TitleBar'
import { WelcomeScreen } from '@renderer/components/WelcomeScreen'
import { DownloadsPage } from '@renderer/pages/DownloadsPage'
import { PlayPage } from '@renderer/pages/PlayPage'
import { PluginsPage } from '@renderer/pages/PluginsPage'
import { SettingsPage } from '@renderer/pages/SettingsPage'
import { PlayerPage } from '@renderer/pages/PlayerPage'
import { useAppStore } from '@renderer/store/appStore'

function Splash(): JSX.Element {
  const { t } = useTranslation()

  return (
    <div className="splash" role="status" aria-live="polite">
      <Brand size="md" />
      <p>{t('common.loading')}</p>
    </div>
  )
}

function BootError({ message }: { message: string }): JSX.Element {
  const { t } = useTranslation()

  return (
    <div className="boot-error" role="alert">
      <span className="boot-error__icon" aria-hidden="true">
        <CircleAlert size={28} />
      </span>
      <h1>{t('common.bootErrorTitle')}</h1>
      <p>{t('common.bootErrorBody')}</p>
      <code>{message}</code>
    </div>
  )
}

function MainArea(): JSX.Element {
  const route = useAppStore((state) => state.route)

  switch (route) {
    case 'play':
      return <PlayPage />
    case 'player':
      return <PlayerPage />
    case 'downloads':
      return <DownloadsPage />
    case 'plugins':
      return <PluginsPage />
    case 'settings':
      return <SettingsPage />
    case 'home':
    default:
      return <HomeView />
  }
}

export default function App(): JSX.Element {
  const { t } = useTranslation()
  const ready = useAppStore((state) => state.ready)
  const bootError = useAppStore((state) => state.bootError)
  const settings = useAppStore((state) => state.settings)
  const appInfo = useAppStore((state) => state.appInfo)
  const onboardingComplete = useAppStore((state) => state.onboardingComplete)
  const init = useAppStore((state) => state.init)

  const prefersDark = useSystemPrefersDark()
  const themePreference = settings?.theme ?? 'dark'
  const resolvedTheme = resolveTheme(themePreference, prefersDark)
  const language = settings?.language

  useEffect(() => {
    void init()
  }, [init])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  useEffect(() => {
    if (!language) return
    const root = document.documentElement
    root.lang = language
    root.dir = language === 'ar' ? 'rtl' : 'ltr'
    if (i18n.language !== language) {
      void i18n.changeLanguage(language)
    }
  }, [language])

  if (!ready) {
    return <Splash />
  }

  if (bootError || !settings || !appInfo) {
    return <BootError message={bootError ?? 'Startup did not return application state.'} />
  }

  if (!onboardingComplete) {
    return (
      <div className="app-shell">
        <TitleBar showBrand={false} />
        <WelcomeScreen />
      </div>
    )
  }

  return (
    <div className="app-shell">
      <TitleBar />
      <div className="app-body">
        <Sidebar />
        <main className="main-area">
          <MainArea />
        </main>
      </div>
      <span className="sr-only" aria-live="polite">
        {t('settings.savedNote')}
      </span>
    </div>
  )
}
