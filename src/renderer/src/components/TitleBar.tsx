import type { JSX } from 'react'
import { useTranslation } from 'react-i18next'
import { Copy, Minus, Square, X } from 'lucide-react'
import { useAppStore } from '@renderer/store/appStore'
import { Brand } from './Brand'

interface TitleBarProps {
  showBrand?: boolean
}

/**
 * Custom frameless title bar. Kept physically LTR so Windows controls stay in
 * the familiar top-right position in both English and Arabic.
 */
export function TitleBar({ showBrand = true }: TitleBarProps): JSX.Element {
  const { t } = useTranslation()
  const isMaximized = useAppStore((state) => state.isMaximized)

  const minimize = (): void => {
    void window.fancytube.window.minimize()
  }
  const toggleMaximize = (): void => {
    void window.fancytube.window.toggleMaximize()
  }
  const close = (): void => {
    void window.fancytube.window.close()
  }

  return (
    <header className="titlebar" dir="ltr">
      <div className="titlebar__drag" onDoubleClick={toggleMaximize}>
        {showBrand ? (
          <div className="titlebar__brand">
            <Brand size="sm" />
          </div>
        ) : null}
      </div>
      <div className="titlebar__controls">
        <button
          type="button"
          className="titlebar__button"
          onClick={minimize}
          aria-label={t('titlebar.minimize')}
          title={t('titlebar.minimize')}
        >
          <Minus size={17} strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="titlebar__button"
          onClick={toggleMaximize}
          aria-label={isMaximized ? t('titlebar.restore') : t('titlebar.maximize')}
          title={isMaximized ? t('titlebar.restore') : t('titlebar.maximize')}
        >
          {isMaximized ? (
            <Copy size={14} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Square size={13} strokeWidth={2} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          className="titlebar__button titlebar__button--close"
          onClick={close}
          aria-label={t('titlebar.close')}
          title={t('titlebar.close')}
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
