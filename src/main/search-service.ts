import type { Session } from 'electron'
import { isNativeScope, type NativeScope } from '@shared/browse'
import { interleaveUnique, mixSearchSections } from '@shared/providers/merge'
import type {
  MediaCard,
  MediaProvider,
  ParsedResults,
  SearchResponse
} from '@shared/providers/types'
import {
  musicSearchUrl,
  parseMusicResults,
  parseYouTubeResults,
  youtubeSearchUrl
} from '@shared/providers/youtube'

const DEFAULT_TIMEOUT_MS = 15_000
const CACHE_TTL_MS = 2 * 60 * 1000
const CACHE_LIMIT = 24

export interface SearchServiceOptions {
  session: Session
  userAgent: string
  timeoutMs?: number
}

type LoadOutcome = { ok: true; parsed: ParsedResults } | { ok: false; provider: MediaProvider }

interface CacheEntry {
  expiresAt: number
  response: SearchResponse
}

const EMPTY_PARSED: ParsedResults = { videos: [], playlists: [], channels: [] }

function uniqueProviders(providers: MediaProvider[]): MediaProvider[] {
  return [...new Set(providers)]
}

/**
 * Fetches and parses YouTube + YouTube Music search HTML on behalf of the
 * renderer. Runs in the main process so the renderer stays free of remote
 * network access (the CSP only allows local assets and thumbnail images).
 */
export class SearchService {
  private readonly cache = new Map<string, CacheEntry>()
  private readonly session: Session
  private readonly userAgent: string
  private readonly timeoutMs: number

  constructor(options: SearchServiceOptions) {
    this.session = options.session
    this.userAgent = options.userAgent
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  }

  async search(rawQuery: unknown, rawScope: unknown): Promise<SearchResponse> {
    const query =
      typeof rawQuery === 'string' ? rawQuery.replace(/\s+/g, ' ').trim().slice(0, 300) : ''
    if (query.length === 0) {
      throw new Error('Search query is empty.')
    }

    const scope: NativeScope = isNativeScope(rawScope) ? rawScope : 'all'
    const cacheKey = `${scope}\u0000${query.toLowerCase()}`
    const cached = this.cache.get(cacheKey)
    if (cached && cached.expiresAt > Date.now()) {
      return cached.response
    }

    const response = await this.execute(query, scope)
    if (!response.partial) this.remember(cacheKey, response)
    return response
  }

  private async execute(query: string, scope: NativeScope): Promise<SearchResponse> {
    const pending = new Map<string, Promise<LoadOutcome>>()
    const load = (provider: MediaProvider, url: string): Promise<LoadOutcome> => {
      const existing = pending.get(url)
      if (existing) return existing
      const request = this.fetchParsed(provider, url)
      pending.set(url, request)
      return request
    }

    const musicRequest = load('youtube-music', musicSearchUrl(query))

    if (scope === 'playlists' || scope === 'channels') {
      const filter = scope === 'playlists' ? 'playlists' : 'channels'
      const [youtube, music] = await Promise.all([
        load('youtube', youtubeSearchUrl(query, filter)),
        musicRequest
      ])
      if (!youtube.ok && !music.ok) {
        throw new Error('Could not reach YouTube or YouTube Music.')
      }
      const failedProviders = uniqueProviders(
        [youtube, music].filter((outcome) => !outcome.ok).map((outcome) => outcome.provider)
      )
      const partial = failedProviders.length > 0
      const youtubeCards = youtube.ok
        ? scope === 'playlists'
          ? youtube.parsed.playlists
          : youtube.parsed.channels
        : []
      const musicCards = music.ok
        ? scope === 'playlists'
          ? music.parsed.playlists
          : music.parsed.channels
        : []
      const cards: MediaCard[] = interleaveUnique([youtubeCards, musicCards])
      if (cards.length === 0 && partial) {
        throw new Error('Search sources failed before returning any results.')
      }
      return {
        query,
        scope,
        cards,
        partial,
        failedProviders,
        fetchedAt: Date.now()
      }
    }

    const [ytAll, ytPlaylists, ytChannels, music] = await Promise.all([
      load('youtube', youtubeSearchUrl(query, 'all')),
      load('youtube', youtubeSearchUrl(query, 'playlists')),
      load('youtube', youtubeSearchUrl(query, 'channels')),
      musicRequest
    ])
    const outcomes = [ytAll, ytPlaylists, ytChannels, music]
    if (outcomes.every((outcome) => !outcome.ok)) {
      throw new Error('Could not reach YouTube or YouTube Music.')
    }

    const failedProviders = uniqueProviders(
      outcomes.filter((outcome) => !outcome.ok).map((outcome) => outcome.provider)
    )
    const partial = failedProviders.length > 0

    const musicParsed = music.ok ? music.parsed : EMPTY_PARSED
    const ytVideos = ytAll.ok ? ytAll.parsed.videos : []
    const ytPlaylistCards = ytPlaylists.ok
      ? ytPlaylists.parsed.playlists
      : ytAll.ok
        ? ytAll.parsed.playlists
        : []
    const ytChannelCards = ytChannels.ok
      ? ytChannels.parsed.channels
      : ytAll.ok
        ? ytAll.parsed.channels
        : []

    const cards = mixSearchSections(
      interleaveUnique([ytVideos, musicParsed.videos]),
      interleaveUnique([ytPlaylistCards, musicParsed.playlists]),
      interleaveUnique([ytChannelCards, musicParsed.channels])
    )

    if (cards.length === 0 && partial) {
      throw new Error('Search sources failed before returning any results.')
    }

    return {
      query,
      scope,
      cards,
      partial,
      failedProviders,
      fetchedAt: Date.now()
    }
  }

  private async fetchParsed(provider: MediaProvider, url: string): Promise<LoadOutcome> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.timeoutMs)
    try {
      const response = await this.session.fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': this.userAgent,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9'
        },
        redirect: 'follow',
        signal: controller.signal
      })
      if (!response.ok) {
        return { ok: false, provider }
      }
      const html = await response.text()
      const parsed = provider === 'youtube' ? parseYouTubeResults(html) : parseMusicResults(html)
      return { ok: true, parsed }
    } catch {
      return { ok: false, provider }
    } finally {
      clearTimeout(timer)
    }
  }

  private remember(key: string, response: SearchResponse): void {
    this.cache.delete(key)
    this.cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, response })
    while (this.cache.size > CACHE_LIMIT) {
      const oldest = this.cache.keys().next().value
      if (typeof oldest !== 'string') break
      this.cache.delete(oldest)
    }
  }
}
