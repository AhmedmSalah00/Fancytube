import type { MediaCard, ParsedResults } from './types'

export type YouTubeSearchFilter = 'all' | 'playlists' | 'channels'

const YOUTUBE_SEARCH_FILTERS: Record<Exclude<YouTubeSearchFilter, 'all'>, string> = {
  playlists: 'EgIQAw%3D%3D',
  channels: 'EgIQAg%3D%3D'
}

/** Builds the HTML search URL used by the native YouTube search requests. */
export function youtubeSearchUrl(query: string, filter: YouTubeSearchFilter = 'all'): string {
  const params = new URLSearchParams({ search_query: query.trim(), hl: 'en', gl: 'US' })
  let url = `https://www.youtube.com/results?${params.toString()}`
  if (filter !== 'all') {
    url += `&sp=${YOUTUBE_SEARCH_FILTERS[filter]}`
  }
  return url
}

/** Builds the YouTube Music search URL. */
export function musicSearchUrl(query: string): string {
  const params = new URLSearchParams({ q: query.trim(), hl: 'en' })
  return `https://music.youtube.com/search?${params.toString()}`
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' '
}

/** Decodes the handful of HTML entities YouTube puts in `simpleText` fields. */
export function decodeEntities(input: string): string {
  return input.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (match, code: string) => {
    if (code.startsWith('#x') || code.startsWith('#X')) {
      const value = Number.parseInt(code.slice(2), 16)
      return Number.isFinite(value) && value > 0 && value <= 0x10ffff
        ? String.fromCodePoint(value)
        : match
    }
    if (code.startsWith('#')) {
      const value = Number.parseInt(code.slice(1), 10)
      return Number.isFinite(value) && value > 0 && value <= 0x10ffff
        ? String.fromCodePoint(value)
        : match
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match
  })
}

function cleanText(value: string): string | null {
  const normalized = decodeEntities(value).replace(/\s+/g, ' ').trim()
  return normalized.length > 0 ? normalized : null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function get(value: unknown, ...path: Array<string | number>): unknown {
  let current: unknown = value
  for (const key of path) {
    if (typeof key === 'number') {
      if (!Array.isArray(current)) return undefined
      current = current[key]
    } else {
      if (!isRecord(current)) return undefined
      current = current[key]
    }
  }
  return current
}

/** Reads a YouTube text object: plain string, `{ simpleText }`, `{ content }` or `{ runs }`. */
function textOf(value: unknown): string | null {
  if (typeof value === 'string') return cleanText(value)
  if (!isRecord(value)) return null
  if (typeof value.simpleText === 'string') return cleanText(value.simpleText)
  if (typeof value.content === 'string') return cleanText(value.content)
  if (Array.isArray(value.runs)) {
    const joined = value.runs
      .map((run) => (isRecord(run) && typeof run.text === 'string' ? run.text : ''))
      .join('')
    return cleanText(joined)
  }
  return null
}

function normalizeThumbUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed.length === 0) return null
  const candidate = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed
  return /^https?:\/\//i.test(candidate) ? candidate : null
}

function pickLargestThumb(list: unknown): string | null {
  if (!Array.isArray(list)) return null
  let best: { url: string; area: number } | null = null
  for (const entry of list) {
    if (!isRecord(entry)) continue
    const url = normalizeThumbUrl(entry.url)
    if (!url) continue
    const width = typeof entry.width === 'number' ? entry.width : 0
    const height = typeof entry.height === 'number' ? entry.height : 0
    const area = width * height
    if (!best || area >= best.area) {
      best = { url, area }
    }
  }
  return best?.url ?? null
}

function compactParts(parts: Array<string | null | undefined>, separator = ' · '): string | null {
  const kept = parts.map((part) => (part ?? '').trim()).filter((part) => part.length > 0)
  return kept.length > 0 ? kept.join(separator) : null
}

function validVideoId(value: unknown): string | null {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(value) ? value : null
}

function validPlaylistId(value: unknown): string | null {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{2,128}$/.test(value) ? value : null
}

/* -------------------------------------------------------------------------- */
/*                             YouTube (www.youtube)                          */
/* -------------------------------------------------------------------------- */

/**
 * Extracts `ytInitialData` from a YouTube HTML document. YouTube assigns it
 * either as a plain `var ytInitialData = {...}` or appends it to an array.
 */
export function extractYouTubeInitialData(html: string): unknown | null {
  const patterns = [
    /ytInitialData\s*=\s*(\{[\s\S]+?\});?\s*<\/script>/,
    /ytInitialData"\s*\]\s*=\s*(\{[\s\S]+?\});?\s*<\/script>/
  ]
  for (const pattern of patterns) {
    const match = pattern.exec(html)
    if (!match?.[1]) continue
    try {
      const parsed: unknown = JSON.parse(match[1])
      if (parsed && typeof parsed === 'object') return parsed
    } catch {
      // Try the next pattern.
    }
  }
  return null
}

function mapYouTubeVideo(renderer: Record<string, unknown>): MediaCard | null {
  const videoId = validVideoId(renderer.videoId)
  if (!videoId) return null

  const title = textOf(renderer.title) ?? videoId
  const author =
    textOf(renderer.ownerText) ??
    textOf(renderer.longBylineText) ??
    textOf(renderer.shortBylineText)
  const views = textOf(renderer.viewCountText) ?? textOf(renderer.shortViewCountText)
  const published = textOf(renderer.publishedTimeText)
  const meta = compactParts([views, published])

  let badge: string | null = textOf(renderer.lengthText)
  if (!badge) {
    for (const overlay of asArray(renderer.thumbnailOverlays)) {
      const status = get(overlay, 'thumbnailOverlayTimeStatusRenderer')
      if (!isRecord(status)) continue
      badge = textOf(status.text)
      if (badge) break
      if (status.style === 'LIVE' || status.style === 'UPCOMING') {
        badge = status.style
        break
      }
    }
  }

  return {
    id: `youtube:video:${videoId}`,
    kind: 'video',
    provider: 'youtube',
    sourceId: videoId,
    title,
    url: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnail: pickLargestThumb(get(renderer, 'thumbnail', 'thumbnails')),
    author,
    meta,
    badge
  }
}

const PLAYLIST_BOILERPLATE = new Set(['playlist', 'view full playlist', 'mix', 'mix playlist'])

function mapLockupPlaylist(lockup: Record<string, unknown>): MediaCard | null {
  if (lockup.contentType !== 'LOCKUP_CONTENT_TYPE_PLAYLIST') return null
  const sourceId = validPlaylistId(lockup.contentId)
  if (!sourceId) return null

  const metadata = get(lockup, 'metadata', 'lockupMetadataViewModel')
  const title = textOf(get(metadata, 'title')) ?? sourceId

  let author: string | null = null
  for (const row of asArray(
    get(metadata, 'metadata', 'contentMetadataViewModel', 'metadataRows')
  )) {
    for (const part of asArray(get(row, 'metadataParts'))) {
      const text = textOf(get(part, 'text'))
      if (text && !PLAYLIST_BOILERPLATE.has(text.toLowerCase())) {
        author = text
        break
      }
    }
    if (author) break
  }

  const primary = get(
    lockup,
    'contentImage',
    'collectionThumbnailViewModel',
    'primaryThumbnail',
    'thumbnailViewModel'
  )
  let badge: string | null = null
  for (const overlay of asArray(get(primary, 'overlays'))) {
    for (const entry of asArray(
      get(overlay, 'thumbnailOverlayBadgeViewModel', 'thumbnailBadges')
    )) {
      const text = textOf(get(entry, 'thumbnailBadgeViewModel', 'text'))
      if (text) {
        badge = text
        break
      }
    }
    if (badge) break
  }

  return {
    id: `youtube:playlist:${sourceId}`,
    kind: 'playlist',
    provider: 'youtube',
    sourceId,
    title,
    url: `https://www.youtube.com/playlist?list=${encodeURIComponent(sourceId)}`,
    thumbnail: pickLargestThumb(get(primary, 'image', 'sources')),
    author,
    meta: null,
    badge
  }
}

function mapClassicPlaylist(renderer: Record<string, unknown>): MediaCard | null {
  const sourceId = validPlaylistId(renderer.playlistId)
  if (!sourceId) return null
  const author = textOf(renderer.shortBylineText) ?? textOf(renderer.longBylineText)
  return {
    id: `youtube:playlist:${sourceId}`,
    kind: 'playlist',
    provider: 'youtube',
    sourceId,
    title: textOf(renderer.title) ?? sourceId,
    url: `https://www.youtube.com/playlist?list=${encodeURIComponent(sourceId)}`,
    thumbnail: pickLargestThumb(get(renderer, 'thumbnail', 'thumbnails')),
    author,
    meta: null,
    badge: textOf(renderer.videoCountText) ?? textOf(renderer.videoCountShortText)
  }
}

function mapYouTubeChannel(renderer: Record<string, unknown>): MediaCard | null {
  const channelId = typeof renderer.channelId === 'string' ? renderer.channelId.trim() : ''
  if (!channelId) return null

  const rawUrl =
    textOf(get(renderer, 'navigationEndpoint', 'commandMetadata', 'webCommandMetadata', 'url')) ??
    textOf(get(renderer, 'navigationEndpoint', 'browseEndpoint', 'canonicalBaseUrl'))
  let url = `https://www.youtube.com/channel/${encodeURIComponent(channelId)}`
  if (rawUrl && rawUrl.startsWith('/')) {
    url = `https://www.youtube.com${rawUrl}`
  } else if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
    url = rawUrl
  }

  // In channel-filtered results, `videoCountText` carries the @handle and
  // `subscriberCountText` carries the subscriber count.
  const handle = textOf(renderer.videoCountText)
  const subscribers = textOf(renderer.subscriberCountText)
  let author: string | null = null
  let meta: string | null
  if (handle && handle.startsWith('@')) {
    author = handle
    meta = subscribers
  } else {
    meta = compactParts([subscribers, handle])
  }

  return {
    id: `youtube:channel:${channelId}`,
    kind: 'channel',
    provider: 'youtube',
    sourceId: channelId,
    title: textOf(renderer.title) ?? handle ?? channelId,
    url,
    thumbnail: pickLargestThumb(get(renderer, 'thumbnail', 'thumbnails')),
    author,
    meta,
    badge: null
  }
}

function walkYouTube(node: unknown, results: ParsedResults): void {
  if (Array.isArray(node)) {
    for (const item of node) walkYouTube(item, results)
    return
  }
  if (!isRecord(node)) return

  for (const [key, value] of Object.entries(node)) {
    if (isRecord(value)) {
      if (key === 'videoRenderer') {
        const card = mapYouTubeVideo(value)
        if (card) results.videos.push(card)
        continue
      }
      if (key === 'lockupViewModel') {
        const card = mapLockupPlaylist(value)
        if (card) results.playlists.push(card)
        continue
      }
      if (key === 'playlistRenderer') {
        const card = mapClassicPlaylist(value)
        if (card) results.playlists.push(card)
        continue
      }
      if (key === 'channelRenderer') {
        const card = mapYouTubeChannel(value)
        if (card) results.channels.push(card)
        continue
      }
    }
    walkYouTube(value, results)
  }
}

/** Parses every video, playlist and channel card from a YouTube search page. */
export function parseYouTubeResults(html: string): ParsedResults {
  const results: ParsedResults = { videos: [], playlists: [], channels: [] }
  const data = extractYouTubeInitialData(html)
  if (data) walkYouTube(data, results)
  return results
}

/* -------------------------------------------------------------------------- */
/*                             YouTube Music (web remix)                      */
/* -------------------------------------------------------------------------- */

/**
 * Decodes a JavaScript single-quoted string literal body (the escaped blobs
 * YouTube Music embeds in its `initialData.push({...})` bootstrap script).
 */
export function decodeJsString(raw: string): string {
  let out = ''
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw.charAt(i)
    if (ch !== '\\') {
      out += ch
      continue
    }
    i += 1
    if (i >= raw.length) break
    const esc = raw.charAt(i)
    switch (esc) {
      case 'n':
        out += '\n'
        break
      case 'r':
        out += '\r'
        break
      case 't':
        out += '\t'
        break
      case 'b':
        out += '\b'
        break
      case 'f':
        out += '\f'
        break
      case 'v':
        out += '\v'
        break
      case '0':
        out += '\0'
        break
      case 'x': {
        const hex = raw.slice(i + 1, i + 3)
        if (/^[0-9a-fA-F]{2}$/.test(hex)) {
          out += String.fromCharCode(Number.parseInt(hex, 16))
          i += 2
        } else {
          out += 'x'
        }
        break
      }
      case 'u': {
        if (raw.charAt(i + 1) === '{') {
          const end = raw.indexOf('}', i + 2)
          const hex = end === -1 ? '' : raw.slice(i + 2, end)
          if (/^[0-9a-fA-F]{1,6}$/.test(hex)) {
            const point = Number.parseInt(hex, 16)
            out += point <= 0x10ffff ? String.fromCodePoint(point) : '\uFFFD'
            i = end
          } else {
            out += 'u'
          }
        } else {
          const hex = raw.slice(i + 1, i + 5)
          if (/^[0-9a-fA-F]{4}$/.test(hex)) {
            out += String.fromCharCode(Number.parseInt(hex, 16))
            i += 4
          } else {
            out += 'u'
          }
        }
        break
      }
      default:
        // Covers \/, \\, \' and \" as well as unknown escapes.
        out += esc
        break
    }
  }
  return out
}

const MUSIC_INITIAL_DATA_PUSH =
  /initialData\.push\(\{\s*path:\s*'((?:\\.|[^'\\])*)',\s*params:\s*JSON\.parse\('((?:\\.|[^'\\])*)'\),\s*data:\s*'((?:\\.|[^'\\])*)'\s*\}\)/g

/** Extracts and decodes the `/search` bootstrap payload from YouTube Music HTML. */
export function extractMusicSearchData(html: string): unknown | null {
  MUSIC_INITIAL_DATA_PUSH.lastIndex = 0
  for (const match of html.matchAll(MUSIC_INITIAL_DATA_PUSH)) {
    const path = decodeJsString(match[1] ?? '')
    if (path !== '/search') continue
    try {
      const parsed: unknown = JSON.parse(decodeJsString(match[3] ?? ''))
      if (parsed && typeof parsed === 'object') return parsed
    } catch {
      // Ignore a malformed bootstrap entry and keep looking.
    }
  }
  return null
}

interface MusicNavigation {
  watchVideoId: string | null
  browseId: string | null
  pageType: string | null
}

function collectMusicNavigation(renderer: Record<string, unknown>): MusicNavigation {
  let watchVideoId: string | null = null
  let browseId: string | null = null
  let pageType: string | null = null

  const consider = (endpoint: unknown): void => {
    if (!isRecord(endpoint)) return
    const watch = endpoint.watchEndpoint
    if (!watchVideoId && isRecord(watch) && typeof watch.videoId === 'string' && watch.videoId) {
      watchVideoId = validVideoId(watch.videoId)
    }
    const browse = endpoint.browseEndpoint
    if (!browseId && isRecord(browse) && typeof browse.browseId === 'string' && browse.browseId) {
      browseId = browse.browseId
      const type = get(
        browse,
        'browseEndpointContextSupportedConfigs',
        'browseEndpointContextMusicConfig',
        'pageType'
      )
      pageType = typeof type === 'string' ? type : null
    }
  }

  consider(renderer.navigationEndpoint)
  consider(
    get(
      renderer,
      'overlay',
      'musicItemThumbnailOverlayRenderer',
      'content',
      'musicPlayButtonRenderer',
      'playNavigationEndpoint'
    )
  )
  for (const column of asArray(renderer.flexColumns)) {
    for (const run of asArray(
      get(column, 'musicResponsiveListItemFlexColumnRenderer', 'text', 'runs')
    )) {
      consider(get(run, 'navigationEndpoint'))
    }
  }

  const itemVideo = get(renderer, 'playlistItemData', 'videoId')
  if (!watchVideoId && typeof itemVideo === 'string') {
    watchVideoId = validVideoId(itemVideo)
  }

  return { watchVideoId, browseId, pageType }
}

const MUSIC_ARTIST_PAGES = new Set([
  'MUSIC_PAGE_TYPE_ARTIST',
  'MUSIC_PAGE_TYPE_USER_CHANNEL',
  'MUSIC_PAGE_TYPE_LIBRARY_ARTIST'
])

/** Matches durations such as "3:45" or "1:01:14" found in Music row metadata. */
const MUSIC_DURATION = /^\d{1,3}:\d{2}(?::\d{2})?$/

/**
 * Maps a YouTube Music video/song/episode row. Music describes each row as
 * "Type • details": video rows read "Video • Artist • 5.5M views • 5:37",
 * song rows "Song • Artist" (plays in the third column) and episode rows
 * "Episode • Dec 31, 2021 • Show".
 */
function mapMusicWatchItem(
  navigation: MusicNavigation,
  title: string,
  segments: string[],
  plays: string | null,
  fixedDuration: string | null,
  thumbnail: string | null
): MediaCard | null {
  const sourceId = navigation.watchVideoId
  if (!sourceId) return null

  const label = (segments[0] ?? '').toLowerCase()
  let details = segments.slice(1)
  let badge = cleanText(fixedDuration ?? '')
  const lastDetail = details[details.length - 1]
  if (!badge && lastDetail && MUSIC_DURATION.test(lastDetail)) {
    badge = lastDetail
    details = details.slice(0, -1)
  }

  let author: string | null = details[0] ?? null
  let metaParts = details.slice(1)
  if (label === 'episode' && details.length >= 2) {
    // Episodes put the release date first and the show name last.
    author = details[details.length - 1] ?? null
    metaParts = details.slice(0, -1)
  }

  return {
    id: `youtube-music:video:${sourceId}`,
    kind: 'video',
    provider: 'youtube-music',
    sourceId,
    title,
    url: `https://music.youtube.com/watch?v=${encodeURIComponent(sourceId)}`,
    thumbnail,
    author,
    meta: compactParts([metaParts.join(' · '), plays]),
    badge
  }
}

function mapMusicItem(renderer: Record<string, unknown>): MediaCard | null {
  const flex = asArray(renderer.flexColumns).map(
    (column) => textOf(get(column, 'musicResponsiveListItemFlexColumnRenderer', 'text')) ?? ''
  )
  const title = cleanText(flex[0] ?? '')
  if (!title) return null

  const segments = (flex[1] ?? '')
    .split(/\s*[•·]\s*/)
    .map((segment) => cleanText(segment))
    .filter((segment): segment is string => segment !== null)
  const plays = cleanText(flex[2] ?? '')
  const duration = textOf(
    get(renderer, 'fixedColumns', 0, 'musicResponsiveListItemFixedColumnRenderer', 'text')
  )
  const thumbnail = pickLargestThumb(
    get(renderer, 'thumbnail', 'musicThumbnailRenderer', 'thumbnail', 'thumbnails')
  )
  const navigation = collectMusicNavigation(renderer)

  // Playable rows also link their artist names, so the watch destination must
  // win over any browse endpoint collected from the metadata column.
  if (navigation.watchVideoId) {
    return mapMusicWatchItem(navigation, title, segments, plays, duration, thumbnail)
  }

  if (navigation.browseId && navigation.pageType === 'MUSIC_PAGE_TYPE_PLAYLIST') {
    const sourceId = navigation.browseId.replace(/^VL/, '') || navigation.browseId
    return {
      id: `youtube-music:playlist:${sourceId}`,
      kind: 'playlist',
      provider: 'youtube-music',
      sourceId,
      title,
      url: `https://music.youtube.com/playlist?list=${encodeURIComponent(sourceId)}`,
      thumbnail,
      author: segments[1] ?? null,
      meta: compactParts([segments.slice(3).join(' · ')]),
      badge: segments[2] ?? null
    }
  }

  if (navigation.browseId && navigation.pageType === 'MUSIC_PAGE_TYPE_ALBUM') {
    const sourceId = navigation.browseId
    return {
      id: `youtube-music:playlist:${sourceId}`,
      kind: 'playlist',
      provider: 'youtube-music',
      sourceId,
      title,
      url: `https://music.youtube.com/browse/${encodeURIComponent(sourceId)}`,
      thumbnail,
      author: segments[1] ?? null,
      meta: compactParts([segments.slice(2).join(' · ')]),
      badge: null
    }
  }

  if (navigation.browseId && navigation.pageType && MUSIC_ARTIST_PAGES.has(navigation.pageType)) {
    const sourceId = navigation.browseId
    const details = segments.slice(1)
    const handle = details.find((segment) => segment.startsWith('@')) ?? null
    const meta = compactParts([details.filter((segment) => !segment.startsWith('@')).join(' · ')])
    return {
      id: `youtube-music:channel:${sourceId}`,
      kind: 'channel',
      provider: 'youtube-music',
      sourceId,
      title,
      url: `https://music.youtube.com/channel/${encodeURIComponent(sourceId)}`,
      thumbnail,
      author: handle,
      meta,
      badge: null
    }
  }

  return null
}

function walkMusic(node: unknown, results: ParsedResults): void {
  if (Array.isArray(node)) {
    for (const item of node) walkMusic(item, results)
    return
  }
  if (!isRecord(node)) return

  for (const [key, value] of Object.entries(node)) {
    if (key === 'musicResponsiveListItemRenderer' && isRecord(value)) {
      const card = mapMusicItem(value)
      if (card) {
        if (card.kind === 'video') results.videos.push(card)
        else if (card.kind === 'playlist') results.playlists.push(card)
        else results.channels.push(card)
      }
      continue
    }
    walkMusic(value, results)
  }
}

/** Parses songs, videos, playlists, albums and artists from a YouTube Music search page. */
export function parseMusicResults(html: string): ParsedResults {
  const results: ParsedResults = { videos: [], playlists: [], channels: [] }
  const data = extractMusicSearchData(html)
  if (data) walkMusic(data, results)
  return results
}
