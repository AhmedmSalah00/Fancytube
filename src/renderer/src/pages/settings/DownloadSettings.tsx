import { useState, type FocusEvent, type JSX, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { FolderOpen } from 'lucide-react'
import { MAX_CONCURRENT_LIMIT, MIN_CONCURRENT_LIMIT } from '@shared/settings'
import { SPEED_LIMIT_OPTIONS, type SpeedLimit } from '@shared/types'
import { useAppStore } from '@renderer/store/appStore'

export function DownloadSettings(): JSX.Element {
  const { t } = useTranslation()
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const [pickerFailed, setPickerFailed] = useState(false)

  if (!settings) return <></>

  const browse = async (): Promise<void> => {
    setPickerFailed(false)
    try {
      const folder = await window.fancytube.chooseDownloadFolder()
      if (folder) {
        await updateSettings({ downloadPath: folder })
      }
    } catch {
      setPickerFailed(true)
    }
  }

  const commitMaxTasks = (event: FocusEvent<HTMLInputElement>): void => {
    const parsed = Number.parseInt(event.currentTarget.value, 10)
    if (!Number.isFinite(parsed)) {
      event.currentTarget.value = String(settings.maxConcurrentDownloads)
      return
    }
    const clamped = Math.min(MAX_CONCURRENT_LIMIT, Math.max(MIN_CONCURRENT_LIMIT, parsed))
    event.currentTarget.value = String(clamped)
    if (clamped !== settings.maxConcurrentDownloads) {
      void updateSettings({ maxConcurrentDownloads: clamped })
    }
  }

  const blurOnEnter = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') event.currentTarget.blur()
  }

  return (
    <section className="settings-section" aria-labelledby="settings-download-heading">
      <header className="settings-section__header">
        <h2 id="settings-download-heading">{t('settings.download.heading')}</h2>
        <p>{t('settings.download.desc')}</p>
      </header>

      <div className="field-group">
        <label className="field-label" htmlFor="download-path">
          {t('settings.download.pathLabel')}
        </label>
        <div className={`path-field ${pickerFailed ? 'path-field--error' : ''}`}>
          <input
            id="download-path"
            className="text-input path-field__input"
            type="text"
            value={settings.downloadPath}
            readOnly
            aria-label={t('settings.download.pathAria')}
          />
          <button
            type="button"
            className="btn btn--soft path-field__button"
            onClick={() => void browse()}
          >
            <FolderOpen size={17} aria-hidden="true" />
            <span>{t('settings.download.browse')}</span>
          </button>
        </div>
        {pickerFailed ? (
          <p className="field-error" role="alert">
            {t('settings.download.chooseError')}
          </p>
        ) : null}
      </div>

      <div className="field-row">
        <div className="field-row__copy">
          <label className="field-label" htmlFor="max-tasks">
            {t('settings.download.maxTasksLabel')}
          </label>
          <p className="field-hint">{t('settings.download.maxTasksHint')}</p>
        </div>
        <input
          key={`max-tasks-${settings.maxConcurrentDownloads}`}
          id="max-tasks"
          className="text-input compact-input"
          type="number"
          inputMode="numeric"
          min={MIN_CONCURRENT_LIMIT}
          max={MAX_CONCURRENT_LIMIT}
          step={1}
          defaultValue={settings.maxConcurrentDownloads}
          onBlur={commitMaxTasks}
          onKeyDown={blurOnEnter}
        />
      </div>

      <div className="field-row">
        <div className="field-row__copy">
          <label className="field-label" htmlFor="speed-limit">
            {t('settings.download.speedLabel')}
          </label>
          <p className="field-hint">{t('settings.download.speedHint')}</p>
        </div>
        <select
          id="speed-limit"
          className="select-input compact-select"
          value={settings.speedLimitMbps}
          onChange={(event) => {
            void updateSettings({ speedLimitMbps: Number(event.target.value) as SpeedLimit })
          }}
        >
          {SPEED_LIMIT_OPTIONS.map((speed) => (
            <option key={speed} value={speed}>
              {speed === 0
                ? t('settings.download.speedUnlimited')
                : t('settings.download.speedValue', { value: speed })}
            </option>
          ))}
        </select>
      </div>
    </section>
  )
}
