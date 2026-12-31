import type { JSX } from 'react'
import type { EmbeddedKey } from '@shared/browse'
import { useAppStore } from '@renderer/store/appStore'
import { BrowserToolbar } from './BrowserToolbar'
import { EmbeddedFrame } from './EmbeddedFrame'

interface WebBrowserPaneProps {
  viewKey: EmbeddedKey
  /** Provider search URL or direct URL; omitted while a provider tab shows its home page. */
  url?: string
  nonce?: number
  label: string
  /** When true the toolbar shows a "Back to results" button that closes the direct browser. */
  backToResults?: boolean
}

/** Toolbar + embedded view used by the web provider tabs and the direct-URL browser. */
export function WebBrowserPane({
  viewKey,
  url,
  nonce,
  label,
  backToResults = false
}: WebBrowserPaneProps): JSX.Element {
  const state = useAppStore((store) =>
    store.embeddedState && store.embeddedState.key === viewKey ? store.embeddedState : null
  )
  const closeBrowser = useAppStore((store) => store.closeBrowser)

  return (
    <div className="web-pane">
      <BrowserToolbar
        viewKey={viewKey}
        state={state}
        fallbackUrl={url ?? ''}
        onBackToSearch={backToResults ? closeBrowser : undefined}
      />
      <EmbeddedFrame viewKey={viewKey} url={url} nonce={nonce} label={label} />
    </div>
  )
}
