import { classifySearchInput } from './search'

/** Embedded WebContentsView slots. Each one has its own persistent session partition. */
export const EMBEDDED_KEYS = [
  'youtube',
  'music',
  'google',
  'tiktok',
  'facebook',
  'instagram',
  'web'
] as const

export type EmbeddedKey = (typeof EMBEDDED_KEYS)[number]

/** Search result tabs that open the real site in a built-in browser view. */
export const WEB_PROVIDERS = ['google', 'tiktok', 'facebook', 'instagram'] as const
export type WebProvider = (typeof WEB_PROVIDERS)[number]

export const SEARCH_SCOPES = [
  'all',
  'google',
  'tiktok',
  'facebook',
  'instagram',
  'playlists',
  'channels'
] as const
export type SearchScope = (typeof SEARCH_SCOPES)[number]

export const NATIVE_SCOPES = ['all', 'playlists', 'channels'] as const
export type NativeScope = (typeof NATIVE_SCOPES)[number]

export const SITE_HOME_URLS: Record<EmbeddedKey, string> = {
  youtube: 'https://www.youtube.com/',
  music: 'https://music.youtube.com/',
  google: 'https://www.google.com/',
  tiktok: 'https://www.tiktok.com/',
  facebook: 'https://www.facebook.com/',
  instagram: 'https://www.instagram.com/',
  web: 'https://www.google.com/'
}

export const EMBEDDED_PARTITIONS: Record<EmbeddedKey, string> = {
  youtube: 'persist:fancytube-youtube',
  music: 'persist:fancytube-music',
  google: 'persist:fancytube-google',
  tiktok: 'persist:fancytube-tiktok',
  facebook: 'persist:fancytube-facebook',
  instagram: 'persist:fancytube-instagram',
  web: 'persist:fancytube-web'
}

export function isWebProvider(value: unknown): value is WebProvider {
  return typeof value === 'string' && (WEB_PROVIDERS as readonly string[]).includes(value)
}

export function isNativeScope(value: unknown): value is NativeScope {
  return typeof value === 'string' && (NATIVE_SCOPES as readonly string[]).includes(value)
}

export function isEmbeddedKey(value: unknown): value is EmbeddedKey {
  return typeof value === 'string' && (EMBEDDED_KEYS as readonly string[]).includes(value)
}

export function isHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 4096) return false
  try {
    const parsed = new URL(value)
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') && parsed.hostname.length > 0
    )
  } catch {
    return false
  }
}

/** URL opened in the built-in browser when a user picks a web search provider tab. */
export function providerSearchUrl(provider: WebProvider, query: string): string {
  const encoded = encodeURIComponent(query.trim())
  switch (provider) {
    case 'google':
      return `https://www.google.com/search?q=${encoded}`
    case 'tiktok':
      return `https://www.tiktok.com/search?q=${encoded}`
    case 'facebook':
      return `https://www.facebook.com/search/videos/?q=${encoded}`
    case 'instagram':
      return `https://www.instagram.com/explore/search/keyword/?q=${encoded}`
  }
}

/**
 * Address-bar behaviour: a URL opens directly, plain words run a Google search and
 * empty input returns null so the caller can ignore it.
 */
export function normalizeBrowserInput(raw: string): string | null {
  const parsed = classifySearchInput(raw)
  if (parsed.kind === 'url') return parsed.url
  if (parsed.kind === 'query') {
    return `https://www.google.com/search?q=${encodeURIComponent(parsed.query)}`
  }
  return null
}

export function buildChromeUserAgent(chromeVersion: string): string {
  return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVersion} Safari/537.36`
}

export interface ViewBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface BrowserPresentRequest {
  key: EmbeddedKey
  url?: string
  force?: boolean
  bounds: ViewBounds
}

export interface EmbeddedState {
  key: EmbeddedKey
  url: string
  title: string
  canGoBack: boolean
  canGoForward: boolean
  isLoading: boolean
  failed: boolean
  errorCode: number | null
  errorDescription: string | null
  /** The address that failed to load; used by the retry button. */
  errorUrl: string | null
}

export interface DownloadRequest {
  url: string
  title: string
  source: string
  pageUrl: string
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isValidBounds(value: unknown): value is ViewBounds {
  if (!value || typeof value !== 'object') return false
  const bounds = value as Record<string, unknown>
  if (
    !isFiniteNumber(bounds.x) ||
    !isFiniteNumber(bounds.y) ||
    !isFiniteNumber(bounds.width) ||
    !isFiniteNumber(bounds.height)
  ) {
    return false
  }
  return (
    bounds.x >= 0 &&
    bounds.y >= 0 &&
    bounds.width >= 1 &&
    bounds.height >= 1 &&
    bounds.x <= 20000 &&
    bounds.y <= 20000 &&
    bounds.width <= 20000 &&
    bounds.height <= 20000
  )
}

export function isValidPresentRequest(value: unknown): value is BrowserPresentRequest {
  if (!value || typeof value !== 'object') return false
  const request = value as Record<string, unknown>
  if (!isEmbeddedKey(request.key)) return false
  if (!isValidBounds(request.bounds)) return false
  if (request.url !== undefined && !isHttpUrl(request.url)) return false
  if (request.force !== undefined && typeof request.force !== 'boolean') return false
  return true
}

function cleanTitle(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const normalized = value.replace(/\s+/g, ' ').trim()
  return normalized.length > 0 ? normalized.slice(0, 200) : null
}

/**
 * Validates a download request coming from an embedded page's preload. The page
 * controls url/title/pageUrl, so the host re-checks the URL scheme and derives the
 * source hostname itself.
 */
export function sanitizeDownloadRequest(
  raw: unknown,
  fallbackPageUrl: string
): DownloadRequest | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  if (!isHttpUrl(record.url)) return null

  let source: string
  try {
    source = new URL(record.url).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
  if (source.length === 0) return null

  const pageUrl = isHttpUrl(record.pageUrl)
    ? record.pageUrl
    : isHttpUrl(fallbackPageUrl)
      ? fallbackPageUrl
      : record.url
  const title = cleanTitle(record.title) ?? source

  return { url: record.url, title, source, pageUrl }
}
