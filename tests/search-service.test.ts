import type { Session } from 'electron'
import { describe, expect, it, vi, type Mock } from 'vitest'
import { SearchService } from '../src/main/search-service'
import type { SearchResponse } from '../src/shared/providers/types'
import { musicHtml, youtubeHtml } from './fixtures/providers'

/* --------------------------------- Fixtures ------------------------------- */

const ytAllHtml = youtubeHtml({
  contents: [
    {
      videoRenderer: {
        videoId: 'ytvideo001',
        title: { simpleText: 'YT Video' },
        ownerText: { simpleText: 'YT Channel' },
        lengthText: { simpleText: '1:00' }
      }
    }
  ]
})

const ytPlaylistsHtml = youtubeHtml({
  contents: [
    {
      lockupViewModel: {
        contentId: 'PLshared1',
        contentType: 'LOCKUP_CONTENT_TYPE_PLAYLIST',
        metadata: { lockupMetadataViewModel: { title: { content: 'Shared Playlist' } } }
      }
    }
  ]
})

const ytChannelsHtml = youtubeHtml({
  contents: [
    {
      channelRenderer: {
        channelId: 'UCytchannel1',
        title: { simpleText: 'YT Channel' },
        subscriberCountText: { simpleText: '1M subscribers' }
      }
    }
  ]
})

function musicRow(
  title: string,
  secondLine: string,
  extra: Record<string, unknown>
): { musicResponsiveListItemRenderer: Record<string, unknown> } {
  return {
    musicResponsiveListItemRenderer: {
      flexColumns: [
        { musicResponsiveListItemFlexColumnRenderer: { text: { runs: [{ text: title }] } } },
        {
          musicResponsiveListItemFlexColumnRenderer: {
            text: { runs: [{ text: secondLine }] }
          }
        }
      ],
      ...extra
    }
  }
}

const musicAllHtml = musicHtml({
  contents: [
    musicRow('YT Video', 'Song • Artist', { playlistItemData: { videoId: 'ytvideo001' } }),
    musicRow('Shared Playlist', 'Playlist • Curator • 10 songs', {
      navigationEndpoint: {
        browseEndpoint: {
          browseId: 'VLPLshared1',
          browseEndpointContextSupportedConfigs: {
            browseEndpointContextMusicConfig: { pageType: 'MUSIC_PAGE_TYPE_PLAYLIST' }
          }
        }
      }
    }),
    musicRow('Music Artist', 'Artist • 5K monthly audience', {
      navigationEndpoint: {
        browseEndpoint: {
          browseId: 'UCmusic1',
          browseEndpointContextSupportedConfigs: {
            browseEndpointContextMusicConfig: { pageType: 'MUSIC_PAGE_TYPE_ARTIST' }
          }
        }
      }
    })
  ]
})

interface FakeReply {
  status?: number
  html?: string
  fail?: boolean
}

function createFakeSession(route: (url: URL) => FakeReply): {
  session: Session
  fetchMock: Mock
} {
  const fetchMock = vi.fn(async (input: string) => {
    const reply = route(new URL(input))
    if (reply.fail) throw new Error('network down')
    const status = reply.status ?? 200
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => reply.html ?? ''
    }
  })
  return { session: { fetch: fetchMock } as unknown as Session, fetchMock }
}

function defaultRoute(url: URL): FakeReply {
  if (url.hostname === 'www.youtube.com') {
    const filter = url.searchParams.get('sp')
    if (filter === 'EgIQAw==') return { html: ytPlaylistsHtml }
    if (filter === 'EgIQAg==') return { html: ytChannelsHtml }
    return { html: ytAllHtml }
  }
  if (url.hostname === 'music.youtube.com') return { html: musicAllHtml }
  return { status: 404 }
}

function createService(route: (url: URL) => FakeReply = defaultRoute): {
  service: SearchService
  fetchMock: Mock
} {
  const { session, fetchMock } = createFakeSession(route)
  return {
    service: new SearchService({ session, userAgent: 'FancytubeTest/1.0' }),
    fetchMock
  }
}

function requestedUrls(fetchMock: Mock): string[] {
  return fetchMock.mock.calls.map((call) => String(call[0]))
}

/* ---------------------------------- Tests --------------------------------- */

describe('SearchService', () => {
  it('rejects an empty query without touching the network', async () => {
    const { service, fetchMock } = createService()
    await expect(service.search('   ', 'all')).rejects.toThrow('Search query is empty.')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('searches YouTube and YouTube Music, deduping and mixing the All feed', async () => {
    const { service, fetchMock } = createService()
    const response = await service.search('  lofi   beats ', 'all')

    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(requestedUrls(fetchMock).sort()).toEqual([
      'https://music.youtube.com/search?q=lofi+beats&hl=en',
      'https://www.youtube.com/results?search_query=lofi+beats&hl=en&gl=US',
      'https://www.youtube.com/results?search_query=lofi+beats&hl=en&gl=US&sp=EgIQAg%3D%3D',
      'https://www.youtube.com/results?search_query=lofi+beats&hl=en&gl=US&sp=EgIQAw%3D%3D'
    ])

    expect(response.query).toBe('lofi beats')
    expect(response.scope).toBe('all')
    expect(response.partial).toBe(false)
    expect(response.failedProviders).toEqual([])
    expect(typeof response.fetchedAt).toBe('number')

    // Videos: YouTube first, then the duplicate YouTube Music song is dropped.
    // Playlists: YouTube first, then the YouTube Music copy (VL prefix stripped) is dropped.
    // Channels: both are kept and interleaved (YouTube, then YouTube Music).
    expect(response.cards.map((card) => card.id)).toEqual([
      'youtube:video:ytvideo001',
      'youtube:playlist:PLshared1',
      'youtube:channel:UCytchannel1',
      'youtube-music:channel:UCmusic1'
    ])
  })

  it('passes the Chrome-like User-Agent and accepts headers to session.fetch', async () => {
    const { service, fetchMock } = createService()
    await service.search('lofi', 'all')
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('lofi')
    expect(options.method).toBe('GET')
    expect(options.headers).toMatchObject({ 'User-Agent': 'FancytubeTest/1.0' })
    expect(options.signal).toBeInstanceOf(AbortSignal)
  })

  it('falls back to the All scope for an unknown scope value', async () => {
    const { service } = createService()
    const response = await service.search('lofi', 'bogus')
    expect(response.scope).toBe('all')
  })

  it('caches successful responses for the same query and scope', async () => {
    const { service, fetchMock } = createService()
    const first = await service.search('Lofi', 'all')
    const second = await service.search('  lofi ', 'all')
    expect(second).toBe(first)
    expect(fetchMock).toHaveBeenCalledTimes(4)

    await service.search('lofi', 'playlists')
    expect(fetchMock).toHaveBeenCalledTimes(6)
  })

  it('answers the Playlists scope with deduped playlists from both providers', async () => {
    const { service, fetchMock } = createService()
    const response = await service.search('lofi', 'playlists')

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(requestedUrls(fetchMock).sort()).toEqual([
      'https://music.youtube.com/search?q=lofi&hl=en',
      'https://www.youtube.com/results?search_query=lofi&hl=en&gl=US&sp=EgIQAw%3D%3D'
    ])
    expect(response.scope).toBe('playlists')
    expect(response.cards.map((card) => card.id)).toEqual(['youtube:playlist:PLshared1'])
    expect(response.partial).toBe(false)
  })

  it('answers the Channels scope with channels from both providers', async () => {
    const { service, fetchMock } = createService()
    const response = await service.search('lofi', 'channels')

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(requestedUrls(fetchMock).sort()).toEqual([
      'https://music.youtube.com/search?q=lofi&hl=en',
      'https://www.youtube.com/results?search_query=lofi&hl=en&gl=US&sp=EgIQAg%3D%3D'
    ])
    expect(response.scope).toBe('channels')
    expect(response.cards.map((card) => card.id)).toEqual([
      'youtube:channel:UCytchannel1',
      'youtube-music:channel:UCmusic1'
    ])
  })

  it('reports a partial response when YouTube Music is unreachable and does not cache it', async () => {
    const { service, fetchMock } = createService((url) => {
      if (url.hostname === 'music.youtube.com') return { fail: true }
      return defaultRoute(url)
    })

    const first = await service.search('lofi', 'all')
    expect(first.partial).toBe(true)
    expect(first.failedProviders).toEqual(['youtube-music'])
    expect(first.cards.map((card) => card.id)).toEqual([
      'youtube:video:ytvideo001',
      'youtube:playlist:PLshared1',
      'youtube:channel:UCytchannel1'
    ])
    expect(fetchMock).toHaveBeenCalledTimes(4)

    // Partial answers are not cached, so the next attempt retries every source.
    const second = await service.search('lofi', 'all')
    expect(second.partial).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(8)
  })

  it('reports a partial response when only YouTube fails', async () => {
    const { service } = createService((url) => {
      if (url.hostname === 'www.youtube.com') return { status: 503 }
      return defaultRoute(url)
    })

    const response = await service.search('lofi', 'all')
    expect(response.partial).toBe(true)
    expect(response.failedProviders).toEqual(['youtube'])
    expect(response.cards.map((card) => card.id)).toEqual([
      'youtube-music:video:ytvideo001',
      'youtube-music:playlist:PLshared1',
      'youtube-music:channel:UCmusic1'
    ])
  })

  it('dedupes failed provider names when there is still a partial result', async () => {
    const { service } = createService((url) => {
      if (url.hostname === 'www.youtube.com') {
        return url.searchParams.has('sp') ? { status: 500 } : { html: ytAllHtml }
      }
      return defaultRoute(url)
    })

    const response = await service.search('lofi', 'all')
    expect(response.partial).toBe(true)
    expect(response.failedProviders).toEqual(['youtube'])
    // The general YouTube response is still used as a fallback for the two
    // filtered requests that failed.
    expect(response.cards.some((card) => card.id === 'youtube:video:ytvideo001')).toBe(true)
    expect(response.cards.some((card) => card.id === 'youtube-music:playlist:PLshared1')).toBe(true)
  })

  it('throws when both providers fail', async () => {
    const { service } = createService((url) => {
      if (url.hostname === 'music.youtube.com') return { status: 500 }
      return { fail: true }
    })
    await expect(service.search('lofi', 'all')).rejects.toThrow(
      'Could not reach YouTube or YouTube Music.'
    )
    await expect(service.search('lofi', 'channels')).rejects.toThrow(
      'Could not reach YouTube or YouTube Music.'
    )
  })

  it('treats an empty but successful response as a ready empty result', async () => {
    const { service } = createService(() => ({ html: '<html><body>nothing</body></html>' }))
    const response: SearchResponse = await service.search('nothing here', 'all')
    expect(response.cards).toEqual([])
    expect(response.partial).toBe(false)
    expect(response.failedProviders).toEqual([])
  })
})
