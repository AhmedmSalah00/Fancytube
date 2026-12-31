import type { NativeScope } from '../browse'

export type MediaCardKind = 'video' | 'playlist' | 'channel'
export type MediaProvider = 'youtube' | 'youtube-music'

/** A single card rendered in Fancytube's native search results. */
export interface MediaCard {
  /** Globally unique card id, e.g. `youtube:video:abc123`. */
  id: string
  kind: MediaCardKind
  provider: MediaProvider
  /** Provider-native identifier used for de-duplication across sources. */
  sourceId: string
  title: string
  url: string
  thumbnail: string | null
  /** Channel / curator / artist name, or `@handle` for channels. */
  author: string | null
  /** Secondary detail line such as `1.2M views · 2 years ago`. */
  meta: string | null
  /** Short overlay text such as a duration (`12:34`) or `50 videos`. */
  badge: string | null
}

/** Cards parsed from one HTML response, grouped by kind. */
export interface ParsedResults {
  videos: MediaCard[]
  playlists: MediaCard[]
  channels: MediaCard[]
}

export interface SearchResponse {
  query: string
  scope: NativeScope
  cards: MediaCard[]
  /** True when at least one source request failed but the search still produced a partial response. */
  partial: boolean
  failedProviders: MediaProvider[]
  fetchedAt: number
}
