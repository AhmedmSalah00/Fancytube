import { ipcRenderer } from 'electron'
import type { IPC } from '@shared/ipc'

/**
 * Inlined instead of importing @shared/ipc at runtime: sandboxed preload
 * scripts cannot require shared Rollup chunks, so each preload entry must
 * bundle into one self-contained file. The annotation keeps the channel name
 * tied to the shared IPC map at compile time.
 */
const EMBEDDED_DOWNLOAD_CLICK: (typeof IPC)['embeddedDownloadClick'] = 'embedded:download-click'

/**
 * Injected into every managed embedded WebContentsView. Adds Fancytube
 * download buttons to YouTube / YouTube Music thumbnails, action rows and
 * generic <video> players, then reports clicks to the main process. Main
 * re-validates the payload and forwards it to the Fancytube window.
 */

interface DownloadTarget {
  url: string
  title: string
}

const SVG_NS = 'http://www.w3.org/2000/svg'
const MEDIA_EXTENSION = /\.(mp4|webm|m4v|mov|mkv|mp3|m4a|aac|ogg|oga|opus|wav|flac)$/i
const VIDEO_ID = /^[A-Za-z0-9_-]{6,64}$/

const CARD_SELECTOR = [
  'ytd-rich-item-renderer',
  'ytd-video-renderer',
  'ytd-grid-video-renderer',
  'ytd-compact-video-renderer',
  'ytd-playlist-video-renderer',
  'ytd-playlist-panel-video-renderer',
  'ytd-reel-item-renderer',
  'yt-lockup-view-model',
  'ytm-shorts-lockup-view-model',
  'ytm-shorts-lockup-view-model-v2',
  'ytmusic-responsive-list-item-renderer',
  'ytmusic-two-row-item-renderer',
  'ytmusic-card-shelf-renderer',
  'ytmusic-player-queue-item',
  'ytmusic-grid-renderer',
  'li',
  'article'
].join(', ')

const CARD_TITLE_SELECTOR = [
  'yt-formatted-string.title',
  '.song-title',
  '#video-title',
  '#video-title-link',
  'a#video-title-link',
  '.yt-lockup-metadata-view-model__title',
  '.yt-lockup-metadata-view-model-wiz__title',
  '.shortsLockupViewModelHostMetadataTitle',
  'h3 .yt-core-attributed-string',
  'h3'
].join(', ')

interface ActionRowConfig {
  id: string
  selector: string
  variant: 'pill' | 'compact'
  position: 'first' | 'last'
  getTarget: () => DownloadTarget | null
}

function isTopFrame(): boolean {
  try {
    return window.top === window
  } catch {
    return false
  }
}

function cleanTitle(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim().slice(0, 200)
}

function cleanDocumentTitle(): string {
  return cleanTitle(document.title.replace(/\s*[-–—]\s*YouTube(\s+Music)?\s*$/i, ''))
}

function firstTitle(...values: Array<string | null | undefined>): string {
  for (const value of values) {
    const cleaned = cleanTitle(value)
    if (cleaned.length > 0) return cleaned
  }
  return cleanDocumentTitle() || location.hostname
}

function httpUrl(raw: string | null | undefined): URL | null {
  if (!raw) return null
  try {
    const url = new URL(raw, location.href)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

function validVideoId(value: string | null | undefined): string | null {
  return value && VIDEO_ID.test(value) ? value : null
}

/**
 * Converts a YouTube / YouTube Music URL to the canonical single-video URL we
 * hand to the download engine (playlist/radio query parameters are dropped).
 */
function canonicalYouTubeTarget(input: URL): DownloadTarget | null {
  const host = input.hostname.toLowerCase().replace(/^www\./, '')

  if (host === 'youtu.be') {
    const id = validVideoId(input.pathname.split('/').filter(Boolean)[0])
    return id ? { url: `https://www.youtube.com/watch?v=${id}`, title: '' } : null
  }

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    const isMusic = host === 'music.youtube.com'
    const videoId = validVideoId(input.searchParams.get('v'))
    if (input.pathname === '/watch' && videoId) {
      return {
        url: isMusic
          ? `https://music.youtube.com/watch?v=${videoId}`
          : `https://www.youtube.com/watch?v=${videoId}`,
        title: ''
      }
    }
    if (
      !isMusic &&
      (input.pathname.startsWith('/shorts/') || input.pathname.startsWith('/live/'))
    ) {
      const id = validVideoId(input.pathname.split('/').filter(Boolean)[1])
      return id ? { url: `https://www.youtube.com/watch?v=${id}`, title: '' } : null
    }
  }

  return null
}

function createIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2.4')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  for (const d of ['M12 3v12', 'm7 10 5 5 5-5', 'M5 21h14']) {
    const path = document.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', d)
    svg.appendChild(path)
  }
  return svg
}

function createButton(variant: 'overlay' | 'pill' | 'compact' | 'inline'): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = `ft-download-button ft-download-button--${variant}`
  if (variant === 'compact') {
    button.classList.add('ft-download-button--pill')
  }
  button.title = 'Download with Fancytube'
  button.setAttribute('aria-label', 'Download with Fancytube')
  button.appendChild(createIcon())
  if (variant === 'pill') {
    const label = document.createElement('span')
    label.className = 'ft-download-button__label'
    label.textContent = 'Download'
    button.appendChild(label)
  }
  return button
}

function sendDownload(getTarget: () => DownloadTarget | null): void {
  try {
    const target = getTarget()
    if (!target) return
    ipcRenderer.send(EMBEDDED_DOWNLOAD_CLICK, {
      url: target.url,
      title: target.title,
      pageUrl: location.href
    })
  } catch {
    // Never break the host page if a click handler runs mid-navigation.
  }
}

function wireButton(button: HTMLButtonElement, getTarget: () => DownloadTarget | null): void {
  button.addEventListener('click', (event) => {
    event.preventDefault()
    event.stopPropagation()
    event.stopImmediatePropagation()
    sendDownload(getTarget)
  })
}

function isThumbnailAnchor(anchor: HTMLAnchorElement): boolean {
  if (anchor.id === 'thumbnail') return true
  if (anchor.querySelector('img, yt-image, yt-thumbnail-view-model')) return true
  const className = typeof anchor.className === 'string' ? anchor.className : ''
  return /thumbnail|content-image|item-thumbnail/i.test(className)
}

function findAnchorTitle(anchor: HTMLAnchorElement): string {
  const card = anchor.closest(CARD_SELECTOR)
  if (card) {
    const titleElement = card.querySelector(CARD_TITLE_SELECTOR)
    const fromCard = firstTitle(titleElement?.getAttribute('title'), titleElement?.textContent)
    if (fromCard !== cleanDocumentTitle() && fromCard !== location.hostname) {
      return fromCard
    }
  }
  const image = anchor.querySelector('img')
  return firstTitle(
    anchor.getAttribute('title'),
    image?.getAttribute('alt'),
    anchor.getAttribute('aria-label')
  )
}

function anchorDownloadTarget(anchor: HTMLAnchorElement): DownloadTarget | null {
  const url = httpUrl(anchor.getAttribute('href'))
  if (!url) return null
  const canonical = canonicalYouTubeTarget(url)
  if (!canonical) return null
  return { url: canonical.url, title: findAnchorTitle(anchor) }
}

function enhanceThumbnailAnchor(anchor: HTMLAnchorElement): void {
  if (anchor.querySelector(':scope > button.ft-download-button[data-ft-thumb="1"]')) return
  if (getComputedStyle(anchor).position === 'static') {
    anchor.classList.add('ft-thumb-host')
  }
  const button = createButton('overlay')
  button.dataset.ftThumb = '1'
  wireButton(button, () => anchorDownloadTarget(anchor))
  anchor.appendChild(button)
}

function directMediaTarget(anchor: HTMLAnchorElement, url: URL): DownloadTarget {
  const anchorText = cleanTitle(anchor.textContent)
  const urlText = anchor.getAttribute('title') ?? anchor.getAttribute('aria-label') ?? anchorText
  const fileName = (() => {
    const last = url.pathname.split('/').filter(Boolean).pop() ?? ''
    try {
      return decodeURIComponent(last)
    } catch {
      return last
    }
  })()
  return { url: url.href, title: firstTitle(urlText, fileName, url.hostname) }
}

function enhanceDirectMediaAnchor(anchor: HTMLAnchorElement): void {
  const next = anchor.nextElementSibling
  if (
    next instanceof HTMLButtonElement &&
    next.classList.contains('ft-download-button') &&
    next.dataset.ftInline === '1'
  ) {
    return
  }
  const button = createButton('inline')
  button.dataset.ftInline = '1'
  wireButton(button, () => {
    const resolved = httpUrl(anchor.getAttribute('href'))
    return resolved ? directMediaTarget(anchor, resolved) : null
  })
  anchor.insertAdjacentElement('afterend', button)
}

function getWatchPageTarget(): DownloadTarget | null {
  const canonical = canonicalYouTubeTarget(new URL(location.href))
  if (!canonical || canonical.url.startsWith('https://music.youtube.com/')) return null
  if (location.pathname !== '/watch') return null
  const titleElement = document.querySelector(
    'ytd-watch-metadata h1 yt-formatted-string, ytd-watch-metadata h1, #above-the-fold h1 yt-formatted-string, h1.ytd-video-primary-info-renderer, h1.title yt-formatted-string'
  )
  return { url: canonical.url, title: firstTitle(titleElement?.textContent) }
}

function getShortsTarget(): DownloadTarget | null {
  if (!location.pathname.startsWith('/shorts/')) return null
  const canonical = canonicalYouTubeTarget(new URL(location.href))
  if (!canonical) return null
  const active: ParentNode =
    document.querySelector('ytd-reel-video-renderer[is-active]') ?? document
  const titleElement = active.querySelector(
    'h2.title, #title yt-formatted-string, yt-formatted-string.title, .title.ytd-reel-video-renderer, #shorts-title, h2'
  )
  return { url: canonical.url, title: firstTitle(titleElement?.textContent) }
}

function getMusicBarTarget(): DownloadTarget | null {
  if (!/(^|\.)music\.youtube\.com$/i.test(location.hostname)) return null
  const canonical = canonicalYouTubeTarget(new URL(location.href))
  if (!canonical) return null
  const titleElement = document.querySelector(
    'ytmusic-player-bar .title, ytmusic-player-bar yt-formatted-string.title, ytmusic-player-bar .song-title'
  )
  return { url: canonical.url, title: firstTitle(titleElement?.textContent) }
}

const ACTION_ROWS: ActionRowConfig[] = [
  {
    id: 'watch',
    selector: '#top-level-buttons-computed',
    variant: 'pill',
    position: 'first',
    getTarget: getWatchPageTarget
  },
  {
    id: 'shorts',
    selector: 'ytd-reel-video-renderer[is-active] #actions',
    variant: 'pill',
    position: 'first',
    getTarget: getShortsTarget
  },
  {
    id: 'music-bar',
    selector: 'ytmusic-player-bar .right-controls-buttons, ytmusic-player-bar .right-controls',
    variant: 'compact',
    position: 'last',
    getTarget: getMusicBarTarget
  }
]

function enhanceActionRows(): void {
  for (const config of ACTION_ROWS) {
    for (const row of document.querySelectorAll<HTMLElement>(config.selector)) {
      const selector = `:scope > button.ft-download-button[data-ft-action="${config.id}"]`
      const existing = row.querySelector(selector)
      if (existing) continue
      const target = config.getTarget()
      if (!target) continue
      const button = createButton(config.variant)
      button.dataset.ftAction = config.id
      wireButton(button, config.getTarget)
      if (config.position === 'first') {
        row.insertBefore(button, row.firstChild)
      } else {
        row.appendChild(button)
      }
    }
  }
}

function enhanceVideoElements(): void {
  for (const video of document.querySelectorAll<HTMLVideoElement>('video')) {
    // YouTube's own player (watch, Shorts and YouTube Music) is covered by the
    // action-row pill buttons above. Other sites get an overlay on the player.
    if (video.closest('#movie_player')) continue
    const host = video.parentElement
    if (!host) continue
    if (host.querySelector(':scope > button.ft-download-button[data-ft-video="1"]')) continue
    if (getComputedStyle(host).position === 'static') {
      host.classList.add('ft-video-host')
    }
    const button = createButton('overlay')
    button.dataset.ftVideo = '1'
    wireButton(button, () => {
      const anchor = host.closest('a[href]')
      const linked = anchor ? anchorDownloadTarget(anchor as HTMLAnchorElement) : null
      if (linked) return linked
      return { url: location.href, title: firstTitle(document.title) }
    })
    host.appendChild(button)
  }
}

function scan(): void {
  if (!document.documentElement) return

  for (const anchor of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    const rawHref = anchor.getAttribute('href')
    if (!rawHref || rawHref.startsWith('#')) continue
    const url = httpUrl(rawHref)
    if (!url) continue

    if (canonicalYouTubeTarget(url)) {
      if (isThumbnailAnchor(anchor)) enhanceThumbnailAnchor(anchor)
    } else if (MEDIA_EXTENSION.test(url.pathname)) {
      enhanceDirectMediaAnchor(anchor)
    }
  }

  enhanceActionRows()
  enhanceVideoElements()
}

let cancelScheduledScan: (() => void) | null = null

function scheduleScan(): void {
  if (cancelScheduledScan) return
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(
      () => {
        cancelScheduledScan = null
        scan()
      },
      { timeout: 800 }
    )
    cancelScheduledScan = () => window.cancelIdleCallback(id)
  } else {
    const id = window.setTimeout(() => {
      cancelScheduledScan = null
      scan()
    }, 250)
    cancelScheduledScan = () => window.clearTimeout(id)
  }
}

function start(): void {
  scan()

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0) {
        scheduleScan()
        return
      }
    }
  })
  observer.observe(document.documentElement, { childList: true, subtree: true })

  // YouTube and YouTube Music are single-page apps; these fire on SPA navigation.
  for (const eventName of ['yt-navigate-finish', 'yt-page-data-updated', 'popstate']) {
    window.addEventListener(eventName, scheduleScan)
  }
  document.addEventListener('yt-navigate-finish', scheduleScan)
}

if (isTopFrame()) {
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', start, { once: true })
  } else {
    start()
  }
}
