import { describe, expect, it } from 'vitest'
import {
  appendUnique,
  cardKey,
  dedupeCards,
  interleaveUnique,
  mixSearchSections
} from '../src/shared/providers/merge'
import type { MediaCard } from '../src/shared/providers/types'
import {
  decodeEntities,
  decodeJsString,
  extractMusicSearchData,
  extractYouTubeInitialData,
  musicSearchUrl,
  parseMusicResults,
  parseYouTubeResults,
  youtubeSearchUrl
} from '../src/shared/providers/youtube'
import { musicHtml, youtubeHtml } from './fixtures/providers'

/* --------------------------------- Fixtures ------------------------------- */

const youtubeData = {
  contents: {
    twoColumnSearchResultsRenderer: {
      primaryContents: {
        sectionListRenderer: {
          contents: [
            {
              itemSectionRenderer: {
                contents: [
                  {
                    videoRenderer: {
                      videoId: 'dQw4w9WgXcQ',
                      title: {
                        runs: [
                          { text: 'Rick Astley - ' },
                          { text: 'Never Gonna Give You Up &amp; More' }
                        ]
                      },
                      ownerText: { runs: [{ text: 'Rick Astley' }] },
                      viewCountText: { simpleText: '1.7B views' },
                      publishedTimeText: { simpleText: '16 years ago' },
                      lengthText: { simpleText: '3:33' },
                      thumbnail: {
                        thumbnails: [
                          {
                            url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/default.jpg',
                            width: 120,
                            height: 90
                          },
                          {
                            url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
                            width: 480,
                            height: 360
                          }
                        ]
                      }
                    }
                  },
                  {
                    lockupViewModel: {
                      contentId: 'PLabc123',
                      contentType: 'LOCKUP_CONTENT_TYPE_PLAYLIST',
                      contentImage: {
                        collectionThumbnailViewModel: {
                          primaryThumbnail: {
                            thumbnailViewModel: {
                              image: {
                                sources: [
                                  {
                                    url: 'https://i.ytimg.com/vi/playlist-thumb.jpg',
                                    width: 360,
                                    height: 202
                                  }
                                ]
                              },
                              overlays: [
                                {
                                  thumbnailOverlayBadgeViewModel: {
                                    thumbnailBadges: [
                                      { thumbnailBadgeViewModel: { text: '50 videos' } }
                                    ]
                                  }
                                }
                              ]
                            }
                          }
                        }
                      },
                      metadata: {
                        lockupMetadataViewModel: {
                          title: { content: 'Lofi Mix' },
                          metadata: {
                            contentMetadataViewModel: {
                              metadataRows: [
                                {
                                  metadataParts: [
                                    { text: { content: 'Lofi Records' } },
                                    { text: { content: 'Playlist' } }
                                  ]
                                }
                              ]
                            }
                          }
                        }
                      }
                    }
                  },
                  {
                    playlistRenderer: {
                      playlistId: 'PLclassic9',
                      title: { simpleText: 'Classic Playlist' },
                      shortBylineText: { runs: [{ text: 'Old School' }] },
                      videoCountText: { runs: [{ text: '12' }, { text: ' videos' }] },
                      thumbnail: {
                        thumbnails: [
                          { url: '//i.ytimg.com/vi/playlist-two.jpg', width: 360, height: 202 }
                        ]
                      }
                    }
                  },
                  {
                    channelRenderer: {
                      channelId: 'UC1234567890',
                      title: { simpleText: 'Lofi Girl' },
                      subscriberCountText: { simpleText: '15.8M subscribers' },
                      videoCountText: { simpleText: '@LofiGirl' },
                      thumbnail: {
                        thumbnails: [
                          { url: 'https://yt3.ggpht.com/avatar.jpg', width: 88, height: 88 }
                        ]
                      },
                      navigationEndpoint: {
                        commandMetadata: { webCommandMetadata: { url: '/@LofiGirl' } },
                        browseEndpoint: { canonicalBaseUrl: '/@LofiGirl' }
                      }
                    }
                  }
                ]
              }
            }
          ]
        }
      }
    }
  }
}

function musicItem(renderer: Record<string, unknown>): Record<string, unknown> {
  return { musicResponsiveListItemRenderer: renderer }
}

const musicData = {
  contents: {
    sectionListRenderer: {
      contents: [
        {
          musicShelfRenderer: {
            contents: [
              musicItem({
                playlistItemData: { videoId: 'songID12345' },
                flexColumns: [
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: "Don't Stop &amp; Go" }] }
                    }
                  },
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: 'Song • The Artist' }] }
                    }
                  },
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: '350K plays' }] }
                    }
                  }
                ],
                fixedColumns: [
                  {
                    musicResponsiveListItemFixedColumnRenderer: {
                      text: { runs: [{ text: '3:45' }] }
                    }
                  }
                ],
                thumbnail: {
                  musicThumbnailRenderer: {
                    thumbnail: {
                      thumbnails: [
                        {
                          url: 'https://lh3.googleusercontent.com/song-thumb=w60-h60',
                          width: 60,
                          height: 60
                        },
                        {
                          url: 'https://lh3.googleusercontent.com/song-thumb=w544-h544',
                          width: 544,
                          height: 544
                        }
                      ]
                    }
                  }
                }
              }),
              musicItem({
                navigationEndpoint: {
                  browseEndpoint: {
                    browseId: 'VLPLmusic42',
                    browseEndpointContextSupportedConfigs: {
                      browseEndpointContextMusicConfig: {
                        pageType: 'MUSIC_PAGE_TYPE_PLAYLIST'
                      }
                    }
                  }
                },
                flexColumns: [
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: 'Lofi Loft' }] }
                    }
                  },
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: 'Playlist • Curator • 87 songs' }] }
                    }
                  }
                ],
                thumbnail: {
                  musicThumbnailRenderer: {
                    thumbnail: {
                      thumbnails: [
                        {
                          url: 'https://lh3.googleusercontent.com/playlist-thumb=w544-h544',
                          width: 544,
                          height: 544
                        }
                      ]
                    }
                  }
                }
              }),
              musicItem({
                navigationEndpoint: {
                  browseEndpoint: {
                    browseId: 'MPREb_album1',
                    browseEndpointContextSupportedConfigs: {
                      browseEndpointContextMusicConfig: { pageType: 'MUSIC_PAGE_TYPE_ALBUM' }
                    }
                  }
                },
                flexColumns: [
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: 'Midnight Album' }] }
                    }
                  },
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: 'Album • Night Singer • 2021' }] }
                    }
                  }
                ]
              }),
              musicItem({
                navigationEndpoint: {
                  browseEndpoint: {
                    browseId: 'UCartist1',
                    browseEndpointContextSupportedConfigs: {
                      browseEndpointContextMusicConfig: { pageType: 'MUSIC_PAGE_TYPE_ARTIST' }
                    }
                  }
                },
                flexColumns: [
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: 'Lofi Girl' }] }
                    }
                  },
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: 'Artist • 4.9M monthly audience' }] }
                    }
                  }
                ]
              }),
              musicItem({
                navigationEndpoint: {
                  browseEndpoint: {
                    browseId: 'UCartist2',
                    browseEndpointContextSupportedConfigs: {
                      browseEndpointContextMusicConfig: {
                        pageType: 'MUSIC_PAGE_TYPE_USER_CHANNEL'
                      }
                    }
                  }
                },
                flexColumns: [
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: 'Profile Page' }] }
                    }
                  },
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: 'Profile • @profilehandle' }] }
                    }
                  }
                ]
              }),
              musicItem({
                navigationEndpoint: {
                  browseEndpoint: {
                    browseId: 'MPSPP_podcast1',
                    browseEndpointContextSupportedConfigs: {
                      browseEndpointContextMusicConfig: {
                        pageType: 'MUSIC_PAGE_TYPE_PODCAST_SHOW'
                      }
                    }
                  }
                },
                flexColumns: [
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: 'Some Podcast' }] }
                    }
                  },
                  {
                    musicResponsiveListItemFlexColumnRenderer: {
                      text: { runs: [{ text: 'Podcast • Someone' }] }
                    }
                  }
                ]
              })
            ]
          }
        }
      ]
    }
  }
}

/* ---------------------------------- URLs ---------------------------------- */

describe('search URL builders', () => {
  it('builds YouTube search URLs with optional filters', () => {
    expect(youtubeSearchUrl('  lofi girl  ')).toBe(
      'https://www.youtube.com/results?search_query=lofi+girl&hl=en&gl=US'
    )
    expect(youtubeSearchUrl('lofi', 'playlists')).toBe(
      'https://www.youtube.com/results?search_query=lofi&hl=en&gl=US&sp=EgIQAw%3D%3D'
    )
    expect(youtubeSearchUrl('lofi', 'channels')).toBe(
      'https://www.youtube.com/results?search_query=lofi&hl=en&gl=US&sp=EgIQAg%3D%3D'
    )
  })

  it('builds YouTube Music search URLs', () => {
    expect(musicSearchUrl(' lofi & jazz ')).toBe(
      'https://music.youtube.com/search?q=lofi+%26+jazz&hl=en'
    )
  })
})

/* ------------------------------- YouTube HTML ----------------------------- */

describe('decodeEntities', () => {
  it('decodes named and numeric entities', () => {
    expect(decodeEntities('Tom &amp; Jerry &lt;3 &#39;quoted&#x27; &#x1F600;')).toBe(
      "Tom & Jerry <3 'quoted' 😀"
    )
  })

  it('leaves unknown or invalid entities untouched', () => {
    expect(decodeEntities('&unknown; &#xZZ; &#0; &amp')).toBe('&unknown; &#xZZ; &#0; &amp')
  })
})

describe('extractYouTubeInitialData', () => {
  it('reads the var assignment form', () => {
    expect(extractYouTubeInitialData(youtubeHtml({ a: 1 }))).toEqual({ a: 1 })
  })

  it('reads the window[...] assignment form', () => {
    expect(extractYouTubeInitialData(youtubeHtml({ b: [1, 2] }, 'window'))).toEqual({
      b: [1, 2]
    })
  })

  it('returns null when there is no data or it is malformed', () => {
    expect(extractYouTubeInitialData('<html></html>')).toBeNull()
    expect(extractYouTubeInitialData('<script>var ytInitialData = {broken;</script>')).toBeNull()
  })
})

describe('parseYouTubeResults', () => {
  it('parses videos, playlist lockups, classic playlists and channels', () => {
    const parsed = parseYouTubeResults(youtubeHtml(youtubeData))
    expect(parsed).toEqual({
      videos: [
        {
          id: 'youtube:video:dQw4w9WgXcQ',
          kind: 'video',
          provider: 'youtube',
          sourceId: 'dQw4w9WgXcQ',
          title: 'Rick Astley - Never Gonna Give You Up & More',
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
          author: 'Rick Astley',
          meta: '1.7B views · 16 years ago',
          badge: '3:33'
        }
      ],
      playlists: [
        {
          id: 'youtube:playlist:PLabc123',
          kind: 'playlist',
          provider: 'youtube',
          sourceId: 'PLabc123',
          title: 'Lofi Mix',
          url: 'https://www.youtube.com/playlist?list=PLabc123',
          thumbnail: 'https://i.ytimg.com/vi/playlist-thumb.jpg',
          author: 'Lofi Records',
          meta: null,
          badge: '50 videos'
        },
        {
          id: 'youtube:playlist:PLclassic9',
          kind: 'playlist',
          provider: 'youtube',
          sourceId: 'PLclassic9',
          title: 'Classic Playlist',
          url: 'https://www.youtube.com/playlist?list=PLclassic9',
          thumbnail: 'https://i.ytimg.com/vi/playlist-two.jpg',
          author: 'Old School',
          meta: null,
          badge: '12 videos'
        }
      ],
      channels: [
        {
          id: 'youtube:channel:UC1234567890',
          kind: 'channel',
          provider: 'youtube',
          sourceId: 'UC1234567890',
          title: 'Lofi Girl',
          url: 'https://www.youtube.com/@LofiGirl',
          thumbnail: 'https://yt3.ggpht.com/avatar.jpg',
          author: '@LofiGirl',
          meta: '15.8M subscribers',
          badge: null
        }
      ]
    })
  })

  it('drops renderers with missing or invalid ids', () => {
    const html = youtubeHtml({
      contents: [
        { videoRenderer: { videoId: 'bad id', title: { simpleText: 'Nope' } } },
        { playlistRenderer: { playlistId: '' } },
        { channelRenderer: { title: { simpleText: 'No id' } } }
      ]
    })
    expect(parseYouTubeResults(html)).toEqual({ videos: [], playlists: [], channels: [] })
  })

  it('returns empty groups when the page has no initial data', () => {
    expect(parseYouTubeResults('<html><body>No results</body></html>')).toEqual({
      videos: [],
      playlists: [],
      channels: []
    })
  })

  it('falls back to thumbnail overlays for live badges and channel IDs for URLs', () => {
    const html = youtubeHtml({
      contents: [
        {
          videoRenderer: {
            videoId: 'liveID1234',
            title: { simpleText: 'Live now' },
            thumbnailOverlays: [
              {
                thumbnailOverlayTimeStatusRenderer: { text: { simpleText: 'LIVE' }, style: 'LIVE' }
              }
            ]
          }
        },
        {
          channelRenderer: {
            channelId: 'UCfallback',
            title: { simpleText: 'Fallback Channel' },
            subscriberCountText: { simpleText: '10 subscribers' }
          }
        }
      ]
    })
    const parsed = parseYouTubeResults(html)
    expect(parsed.videos[0]).toMatchObject({ badge: 'LIVE', author: null, meta: null })
    expect(parsed.channels[0]).toMatchObject({
      url: 'https://www.youtube.com/channel/UCfallback',
      author: null,
      meta: '10 subscribers'
    })
  })
})

/* ------------------------------ YouTube Music ----------------------------- */

describe('decodeJsString', () => {
  it('decodes escapes used by the Music bootstrap', () => {
    expect(decodeJsString('\\/search')).toBe('/search')
    expect(decodeJsString('a\\nb\\tc')).toBe('a\nb\tc')
    expect(decodeJsString('\\x7b\\x7d')).toBe('{}')
    expect(decodeJsString('\\u0041\\u{1F600}')).toBe('A😀')
    expect(decodeJsString('it\\\'s \\"fine\\"')).toBe('it\'s "fine"')
    expect(decodeJsString('\\\\')).toBe('\\')
    expect(decodeJsString('\\q')).toBe('q')
  })

  it('keeps incomplete escapes from throwing', () => {
    expect(decodeJsString('abc\\')).toBe('abc')
    expect(decodeJsString('\\x4')).toBe('x4')
    expect(decodeJsString('\\u12')).toBe('u12')
  })
})

describe('extractMusicSearchData', () => {
  it('decodes the /search bootstrap entry', () => {
    const html = musicHtml({ contents: [{ hello: "it's" }] })
    expect(extractMusicSearchData(html)).toEqual({ contents: [{ hello: "it's" }] })
  })

  it('ignores other bootstrap paths and missing entries', () => {
    const html = musicHtml({ contents: [] }, '/browse')
    expect(html).toContain("path: '\\/browse'")
    expect(extractMusicSearchData(html)).toBeNull()
    expect(extractMusicSearchData('<html></html>')).toBeNull()
    expect(extractMusicSearchData('<html><script>initialData = 1;</script></html>')).toBeNull()
  })
})

describe('parseMusicResults', () => {
  it('parses songs, playlists, albums and channels from the Music search payload', () => {
    const parsed = parseMusicResults(musicHtml(musicData))

    expect(parsed.videos).toEqual([
      {
        id: 'youtube-music:video:songID12345',
        kind: 'video',
        provider: 'youtube-music',
        sourceId: 'songID12345',
        title: "Don't Stop & Go",
        url: 'https://music.youtube.com/watch?v=songID12345',
        thumbnail: 'https://lh3.googleusercontent.com/song-thumb=w544-h544',
        author: 'The Artist',
        meta: '350K plays',
        badge: '3:45'
      }
    ])

    expect(parsed.playlists).toEqual([
      {
        id: 'youtube-music:playlist:PLmusic42',
        kind: 'playlist',
        provider: 'youtube-music',
        sourceId: 'PLmusic42',
        title: 'Lofi Loft',
        url: 'https://music.youtube.com/playlist?list=PLmusic42',
        thumbnail: 'https://lh3.googleusercontent.com/playlist-thumb=w544-h544',
        author: 'Curator',
        meta: null,
        badge: '87 songs'
      },
      {
        id: 'youtube-music:playlist:MPREb_album1',
        kind: 'playlist',
        provider: 'youtube-music',
        sourceId: 'MPREb_album1',
        title: 'Midnight Album',
        url: 'https://music.youtube.com/browse/MPREb_album1',
        thumbnail: null,
        author: 'Night Singer',
        meta: '2021',
        badge: null
      }
    ])

    expect(parsed.channels).toEqual([
      {
        id: 'youtube-music:channel:UCartist1',
        kind: 'channel',
        provider: 'youtube-music',
        sourceId: 'UCartist1',
        title: 'Lofi Girl',
        url: 'https://music.youtube.com/channel/UCartist1',
        thumbnail: null,
        author: null,
        meta: '4.9M monthly audience',
        badge: null
      },
      {
        id: 'youtube-music:channel:UCartist2',
        kind: 'channel',
        provider: 'youtube-music',
        sourceId: 'UCartist2',
        title: 'Profile Page',
        url: 'https://music.youtube.com/channel/UCartist2',
        thumbnail: null,
        author: '@profilehandle',
        meta: null,
        badge: null
      }
    ])
  })

  it('skips podcast shows and rows without a recognised destination', () => {
    const html = musicHtml({
      contents: [
        musicItem({
          navigationEndpoint: {
            browseEndpoint: {
              browseId: 'MPSPP_podcast',
              browseEndpointContextSupportedConfigs: {
                browseEndpointContextMusicConfig: {
                  pageType: 'MUSIC_PAGE_TYPE_PODCAST_SHOW'
                }
              }
            }
          },
          flexColumns: [
            { musicResponsiveListItemFlexColumnRenderer: { text: { simpleText: 'Podcast' } } }
          ]
        }),
        musicItem({
          flexColumns: [
            {
              musicResponsiveListItemFlexColumnRenderer: {
                text: { simpleText: 'No destination' }
              }
            }
          ]
        })
      ]
    })
    expect(parseMusicResults(html)).toEqual({ videos: [], playlists: [], channels: [] })
  })

  it('reads song ids from watch endpoints in flex column runs', () => {
    const html = musicHtml({
      contents: [
        musicItem({
          flexColumns: [
            {
              musicResponsiveListItemFlexColumnRenderer: {
                text: {
                  runs: [
                    {
                      text: 'Row Song',
                      navigationEndpoint: { watchEndpoint: { videoId: 'runVideo9876' } }
                    }
                  ]
                }
              }
            },
            {
              musicResponsiveListItemFlexColumnRenderer: {
                text: { runs: [{ text: 'Song • Artist' }] }
              }
            }
          ]
        })
      ]
    })
    const parsed = parseMusicResults(html)
    expect(parsed.videos).toHaveLength(1)
    expect(parsed.videos[0]).toMatchObject({
      sourceId: 'runVideo9876',
      title: 'Row Song',
      url: 'https://music.youtube.com/watch?v=runVideo9876'
    })
  })

  it('keeps playable rows as videos even when their metadata links to artists', () => {
    const artistRun = (text: string, browseId: string): Record<string, unknown> => ({
      text,
      navigationEndpoint: {
        browseEndpoint: {
          browseId,
          browseEndpointContextSupportedConfigs: {
            browseEndpointContextMusicConfig: { pageType: 'MUSIC_PAGE_TYPE_ARTIST' }
          }
        }
      }
    })
    const html = musicHtml({
      contents: [
        musicItem({
          playlistItemData: { videoId: 'videoRow1234' },
          flexColumns: [
            {
              musicResponsiveListItemFlexColumnRenderer: {
                text: { runs: [{ text: 'Linked Video' }] }
              }
            },
            {
              musicResponsiveListItemFlexColumnRenderer: {
                text: {
                  runs: [
                    { text: 'Video' },
                    { text: ' • ' },
                    artistRun('Artist One', 'UCartistOne'),
                    { text: ' & ' },
                    artistRun('Artist Two', 'UCartistTwo'),
                    { text: ' • 5.5M views • 5:37' }
                  ]
                }
              }
            }
          ]
        }),
        musicItem({
          playlistItemData: { videoId: 'episode1234' },
          flexColumns: [
            {
              musicResponsiveListItemFlexColumnRenderer: {
                text: { runs: [{ text: 'Episode Row' }] }
              }
            },
            {
              musicResponsiveListItemFlexColumnRenderer: {
                text: { runs: [{ text: 'Episode • Dec 31, 2021 • Show Name' }] }
              }
            }
          ]
        }),
        musicItem({
          playlistItemData: { videoId: 'songRow1234' },
          flexColumns: [
            {
              musicResponsiveListItemFlexColumnRenderer: {
                text: { runs: [{ text: 'Song Row' }] }
              }
            },
            {
              musicResponsiveListItemFlexColumnRenderer: {
                text: { runs: [{ text: 'Song • Jinsang • 1:58' }] }
              }
            },
            {
              musicResponsiveListItemFlexColumnRenderer: {
                text: { runs: [{ text: '3M plays' }] }
              }
            }
          ]
        })
      ]
    })
    const parsed = parseMusicResults(html)

    expect(parsed.channels).toEqual([])
    expect(parsed.videos).toEqual([
      {
        id: 'youtube-music:video:videoRow1234',
        kind: 'video',
        provider: 'youtube-music',
        sourceId: 'videoRow1234',
        title: 'Linked Video',
        url: 'https://music.youtube.com/watch?v=videoRow1234',
        thumbnail: null,
        author: 'Artist One & Artist Two',
        meta: '5.5M views',
        badge: '5:37'
      },
      {
        id: 'youtube-music:video:episode1234',
        kind: 'video',
        provider: 'youtube-music',
        sourceId: 'episode1234',
        title: 'Episode Row',
        url: 'https://music.youtube.com/watch?v=episode1234',
        thumbnail: null,
        author: 'Show Name',
        meta: 'Dec 31, 2021',
        badge: null
      },
      {
        id: 'youtube-music:video:songRow1234',
        kind: 'video',
        provider: 'youtube-music',
        sourceId: 'songRow1234',
        title: 'Song Row',
        url: 'https://music.youtube.com/watch?v=songRow1234',
        thumbnail: null,
        author: 'Jinsang',
        meta: '3M plays',
        badge: '1:58'
      }
    ])
  })

  it('returns empty groups when there is no search payload', () => {
    expect(parseMusicResults('<html></html>')).toEqual({
      videos: [],
      playlists: [],
      channels: []
    })
  })
})

/* ---------------------------------- Merge --------------------------------- */

function card(
  kind: MediaCard['kind'],
  sourceId: string,
  provider: MediaCard['provider']
): MediaCard {
  return {
    id: `${provider}:${kind}:${sourceId}`,
    kind,
    provider,
    sourceId,
    title: `${provider} ${kind} ${sourceId}`,
    url: `https://example.com/${sourceId}`,
    thumbnail: null,
    author: null,
    meta: null,
    badge: null
  }
}

describe('card merging', () => {
  it('keys cards by kind and source id, independent of provider', () => {
    expect(cardKey(card('video', 'abc', 'youtube'))).toBe('video:abc')
    expect(cardKey(card('video', 'abc', 'youtube-music'))).toBe('video:abc')
    expect(cardKey(card('playlist', 'abc', 'youtube'))).toBe('playlist:abc')
  })

  it('dedupes while keeping the first occurrence', () => {
    const first = card('playlist', 'PL1', 'youtube')
    const second = card('playlist', 'PL1', 'youtube-music')
    const other = card('playlist', 'PL2', 'youtube')
    expect(dedupeCards([first, second, other])).toEqual([first, other])
  })

  it('interleaves lists round-robin and drops duplicates', () => {
    const yt = [card('video', 'v1', 'youtube'), card('video', 'v2', 'youtube')]
    const ytm = [
      card('video', 'v2', 'youtube-music'),
      card('video', 'v3', 'youtube-music'),
      card('video', 'v4', 'youtube-music')
    ]
    // v2 from YouTube Music wins and the duplicate YouTube v2 is skipped.
    expect(interleaveUnique([yt, ytm]).map((item) => item.id)).toEqual([
      'youtube:video:v1',
      'youtube-music:video:v2',
      'youtube-music:video:v3',
      'youtube-music:video:v4'
    ])
    expect(interleaveUnique([ytm, yt]).map((item) => item.id)).toEqual([
      'youtube-music:video:v2',
      'youtube:video:v1',
      'youtube-music:video:v3',
      'youtube-music:video:v4'
    ])
  })

  it('appends lists in order without duplicates', () => {
    const a = [card('playlist', 'P1', 'youtube'), card('playlist', 'P2', 'youtube')]
    const b = [card('playlist', 'P2', 'youtube-music'), card('playlist', 'P3', 'youtube-music')]
    expect(appendUnique([a, b]).map((item) => item.id)).toEqual([
      'youtube:playlist:P1',
      'youtube:playlist:P2',
      'youtube-music:playlist:P3'
    ])
  })

  it('mixes two videos, a playlist and a channel per round', () => {
    const videos = ['v1', 'v2', 'v3', 'v4', 'v5'].map((id) => card('video', id, 'youtube'))
    const playlists = ['p1', 'p2'].map((id) => card('playlist', id, 'youtube'))
    const channels = ['c1'].map((id) => card('channel', id, 'youtube'))
    const mixed = mixSearchSections(videos, playlists, channels)
    expect(mixed.map((item) => item.sourceId)).toEqual([
      'v1',
      'v2',
      'p1',
      'c1',
      'v3',
      'v4',
      'p2',
      'v5'
    ])
  })

  it('keeps mixing when one kind runs out early and skips duplicates', () => {
    const videos = [card('video', 'v1', 'youtube')]
    const playlists = [
      card('playlist', 'p1', 'youtube'),
      card('playlist', 'p1', 'youtube-music'),
      card('playlist', 'p2', 'youtube')
    ]
    const channels = [card('channel', 'c1', 'youtube'), card('channel', 'c2', 'youtube')]
    const mixed = mixSearchSections(videos, playlists, channels)
    expect(mixed.map((item) => `${item.kind}:${item.sourceId}`)).toEqual([
      'video:v1',
      'playlist:p1',
      'channel:c1',
      'playlist:p2',
      'channel:c2'
    ])
    expect(mixSearchSections([], [], [])).toEqual([])
  })
})
