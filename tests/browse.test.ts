import { describe, expect, it } from 'vitest'
import {
  EMBEDDED_KEYS,
  EMBEDDED_PARTITIONS,
  SITE_HOME_URLS,
  buildChromeUserAgent,
  isEmbeddedKey,
  isHttpUrl,
  isNativeScope,
  isValidBounds,
  isValidPresentRequest,
  isWebProvider,
  normalizeBrowserInput,
  providerSearchUrl,
  sanitizeDownloadRequest
} from '../src/shared/browse'
import { EMBEDDED_CSS } from '../src/shared/embedded-css'
import { IPC } from '../src/shared/ipc'

const bounds = { x: 10, y: 20, width: 640, height: 480 }

describe('embedded view configuration', () => {
  it('gives every embedded key its own persistent partition and home URL', () => {
    const partitions = EMBEDDED_KEYS.map((key) => EMBEDDED_PARTITIONS[key])
    expect(new Set(partitions).size).toBe(EMBEDDED_KEYS.length)
    for (const partition of partitions) {
      expect(partition.startsWith('persist:fancytube-')).toBe(true)
    }
    for (const key of EMBEDDED_KEYS) {
      expect(isHttpUrl(SITE_HOME_URLS[key])).toBe(true)
      expect(SITE_HOME_URLS[key].endsWith('/')).toBe(true)
    }
  })

  it('recognises embedded keys, native scopes and web providers', () => {
    for (const key of EMBEDDED_KEYS) {
      expect(isEmbeddedKey(key)).toBe(true)
    }
    expect(isEmbeddedKey('google')).toBe(true)
    expect(isEmbeddedKey('unknown')).toBe(false)
    expect(isEmbeddedKey(42)).toBe(false)

    expect(isNativeScope('all')).toBe(true)
    expect(isNativeScope('playlists')).toBe(true)
    expect(isNativeScope('channels')).toBe(true)
    expect(isNativeScope('google')).toBe(false)
    expect(isNativeScope(null)).toBe(false)

    expect(isWebProvider('google')).toBe(true)
    expect(isWebProvider('instagram')).toBe(true)
    expect(isWebProvider('youtube')).toBe(false)
    expect(isWebProvider(undefined)).toBe(false)
  })

  it('exposes the IPC channels the embedded preload and main process share', () => {
    expect(IPC.embeddedDownloadClick).toBe('embedded:download-click')
    expect(IPC.browserStateChanged).toBe('browser:state-changed')
    expect(IPC.browserDownloadRequest).toBe('browser:download-request')
    expect(IPC.searchMedia).toBe('search:media')
  })

  it('ships styling for every injected download button variant', () => {
    for (const variant of ['overlay', 'pill', 'compact', 'inline']) {
      expect(EMBEDDED_CSS).toContain(`.ft-download-button--${variant}`)
    }
  })
})

describe('isHttpUrl', () => {
  it('accepts http and https URLs', () => {
    expect(isHttpUrl('https://www.youtube.com/watch?v=abc')).toBe(true)
    expect(isHttpUrl('http://localhost:8080/path?q=1')).toBe(true)
  })

  it('rejects other schemes, malformed values and non-strings', () => {
    for (const value of [
      'javascript:alert(1)',
      'file:///C:/Windows/win.ini',
      'ftp://example.com/file',
      'data:text/html,hi',
      'chrome://settings',
      'https://',
      'not a url',
      '',
      null,
      undefined,
      123
    ]) {
      expect(isHttpUrl(value), String(value)).toBe(false)
    }
  })

  it('rejects overlong URLs', () => {
    expect(isHttpUrl(`https://example.com/${'a'.repeat(5000)}`)).toBe(false)
  })
})

describe('view bounds and present request validation', () => {
  it('accepts finite positive bounds', () => {
    expect(isValidBounds(bounds)).toBe(true)
    expect(isValidBounds({ x: 0, y: 0, width: 1, height: 1 })).toBe(true)
  })

  it('rejects negative, empty, non-finite or huge bounds', () => {
    expect(isValidBounds({ ...bounds, x: -1 })).toBe(false)
    expect(isValidBounds({ ...bounds, y: -1 })).toBe(false)
    expect(isValidBounds({ ...bounds, width: 0 })).toBe(false)
    expect(isValidBounds({ ...bounds, height: 0.5 })).toBe(false)
    expect(isValidBounds({ ...bounds, width: Number.NaN })).toBe(false)
    expect(isValidBounds({ ...bounds, height: Number.POSITIVE_INFINITY })).toBe(false)
    expect(isValidBounds({ ...bounds, width: 20001 })).toBe(false)
    expect(isValidBounds({ ...bounds, x: '10' })).toBe(false)
    expect(isValidBounds(null)).toBe(false)
    expect(isValidBounds('bounds')).toBe(false)
  })

  it('validates present requests', () => {
    expect(isValidPresentRequest({ key: 'youtube', bounds })).toBe(true)
    expect(
      isValidPresentRequest({
        key: 'web',
        bounds,
        url: 'https://example.com/',
        force: true
      })
    ).toBe(true)
    expect(isValidPresentRequest({ key: 'web', bounds, force: false })).toBe(true)
    expect(isValidPresentRequest({ key: 'nope', bounds })).toBe(false)
    expect(isValidPresentRequest({ key: 'web', bounds: { ...bounds, width: 0 } })).toBe(false)
    expect(isValidPresentRequest({ key: 'web', bounds, url: 'javascript:alert(1)' })).toBe(false)
    expect(isValidPresentRequest({ key: 'web', bounds, url: 42 })).toBe(false)
    expect(isValidPresentRequest({ key: 'web', bounds, force: 'yes' })).toBe(false)
    expect(isValidPresentRequest(null)).toBe(false)
  })
})

describe('providerSearchUrl', () => {
  it('builds an encoded search URL for every web provider', () => {
    expect(providerSearchUrl('google', ' lofi & jazz ')).toBe(
      'https://www.google.com/search?q=lofi%20%26%20jazz'
    )
    expect(providerSearchUrl('tiktok', 'cats')).toBe('https://www.tiktok.com/search?q=cats')
    expect(providerSearchUrl('facebook', 'cats')).toBe(
      'https://www.facebook.com/search/videos/?q=cats'
    )
    expect(providerSearchUrl('instagram', '#art')).toBe(
      'https://www.instagram.com/explore/search/keyword/?q=%23art'
    )
  })
})

describe('normalizeBrowserInput', () => {
  it('keeps full URLs', () => {
    expect(normalizeBrowserInput('https://example.com/a?b=1')).toBe('https://example.com/a?b=1')
  })

  it('upgrades bare domains to https', () => {
    expect(normalizeBrowserInput('example.com/watch?v=1')).toBe('https://example.com/watch?v=1')
    expect(normalizeBrowserInput('localhost:3000')).toBe('https://localhost:3000/')
  })

  it('turns words into a Google search', () => {
    expect(normalizeBrowserInput('lofi hip hop')).toBe(
      'https://www.google.com/search?q=lofi%20hip%20hop'
    )
    expect(normalizeBrowserInput('javascript:alert(1)')).toBe(
      'https://www.google.com/search?q=javascript%3Aalert(1)'
    )
  })

  it('returns null for empty input', () => {
    expect(normalizeBrowserInput('')).toBeNull()
    expect(normalizeBrowserInput('   ')).toBeNull()
  })
})

describe('sanitizeDownloadRequest', () => {
  const fallbackPage = 'https://www.youtube.com/watch?v=pageVid1'

  it('accepts a valid request and derives the source hostname', () => {
    expect(
      sanitizeDownloadRequest(
        {
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          title: '  Never   Gonna Give You Up  ',
          pageUrl: 'https://www.youtube.com/watch?v=pageVid1'
        },
        fallbackPage
      )
    ).toEqual({
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      title: 'Never Gonna Give You Up',
      source: 'youtube.com',
      pageUrl: 'https://www.youtube.com/watch?v=pageVid1'
    })
  })

  it('derives the source from subdomains and strips only www', () => {
    const request = sanitizeDownloadRequest(
      { url: 'https://cdn.example.com/clip.mp4', title: 'Clip' },
      fallbackPage
    )
    expect(request?.source).toBe('cdn.example.com')
    expect(request?.pageUrl).toBe(fallbackPage)
  })

  it('falls back to the embedder URL when the page URL is missing or unsafe', () => {
    const missing = sanitizeDownloadRequest(
      { url: 'https://example.com/file.mp4', title: 'File' },
      fallbackPage
    )
    expect(missing?.pageUrl).toBe(fallbackPage)

    const unsafe = sanitizeDownloadRequest(
      { url: 'https://example.com/file.mp4', title: 'File', pageUrl: 'javascript:alert(1)' },
      fallbackPage
    )
    expect(unsafe?.pageUrl).toBe(fallbackPage)

    const noFallback = sanitizeDownloadRequest(
      { url: 'https://example.com/file.mp4', title: 'File' },
      'not-a-url'
    )
    expect(noFallback?.pageUrl).toBe('https://example.com/file.mp4')
  })

  it('uses the source as a title when the title is blank', () => {
    expect(
      sanitizeDownloadRequest({ url: 'https://example.com/a.mp4', title: '   ' }, fallbackPage)
        ?.title
    ).toBe('example.com')
    expect(
      sanitizeDownloadRequest({ url: 'https://example.com/a.mp4', title: 123 }, fallbackPage)?.title
    ).toBe('example.com')
  })

  it('truncates very long titles', () => {
    const title = 'x'.repeat(400)
    const request = sanitizeDownloadRequest(
      { url: 'https://example.com/a.mp4', title },
      fallbackPage
    )
    expect(request?.title).toHaveLength(200)
  })

  it('rejects unsafe, malformed or missing payloads', () => {
    expect(sanitizeDownloadRequest(null, fallbackPage)).toBeNull()
    expect(sanitizeDownloadRequest('https://example.com/a.mp4', fallbackPage)).toBeNull()
    expect(sanitizeDownloadRequest({}, fallbackPage)).toBeNull()
    expect(
      sanitizeDownloadRequest({ url: 'javascript:alert(1)', title: 'x' }, fallbackPage)
    ).toBeNull()
    expect(
      sanitizeDownloadRequest({ url: 'file:///C:/secret.mp4', title: 'x' }, fallbackPage)
    ).toBeNull()
    expect(sanitizeDownloadRequest({ url: 'https://', title: 'x' }, fallbackPage)).toBeNull()
    expect(sanitizeDownloadRequest({ url: 42, title: 'x' }, fallbackPage)).toBeNull()
  })
})

describe('buildChromeUserAgent', () => {
  it('embeds the supplied Chromium version in a Windows desktop UA', () => {
    const ua = buildChromeUserAgent('145.0.7000.10')
    expect(ua).toBe(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.7000.10 Safari/537.36'
    )
  })
})
