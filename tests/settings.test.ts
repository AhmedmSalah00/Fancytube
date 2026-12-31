import { describe, expect, it } from 'vitest'
import {
  createDefaultSettings,
  MAX_CONCURRENT_LIMIT,
  MAX_DOWNLOAD_PATH_LENGTH,
  MIN_CONCURRENT_LIMIT,
  normalizeSettings
} from '@shared/settings'

const DEFAULT_PATH = 'C:\\Users\\Test\\Downloads\\Fancytube'

describe('createDefaultSettings', () => {
  it('matches the agreed defaults', () => {
    expect(createDefaultSettings(DEFAULT_PATH)).toEqual({
      language: 'en',
      theme: 'dark',
      downloadPath: DEFAULT_PATH,
      maxConcurrentDownloads: 4,
      speedLimitMbps: 0,
      notifyProgress: true,
      notifyComplete: false,
      autoCheckUpdates: true
    })
  })
})

describe('normalizeSettings', () => {
  it('applies a valid partial patch without touching other values', () => {
    const current = createDefaultSettings(DEFAULT_PATH)
    const next = normalizeSettings(
      current,
      {
        language: 'ar',
        theme: 'light',
        downloadPath: '  D:\\Media  ',
        maxConcurrentDownloads: 8,
        speedLimitMbps: 50,
        notifyProgress: false,
        notifyComplete: true,
        autoCheckUpdates: false
      },
      DEFAULT_PATH
    )

    expect(next).toEqual({
      language: 'ar',
      theme: 'light',
      downloadPath: 'D:\\Media',
      maxConcurrentDownloads: 8,
      speedLimitMbps: 50,
      notifyProgress: false,
      notifyComplete: true,
      autoCheckUpdates: false
    })
  })

  it('returns a copy of the current settings when the patch is not an object', () => {
    const current = createDefaultSettings(DEFAULT_PATH)
    for (const patch of [null, undefined, 'dark', 42, ['dark']]) {
      const next = normalizeSettings(current, patch, DEFAULT_PATH)
      expect(next).toEqual(current)
      expect(next).not.toBe(current)
    }
  })

  it('ignores unknown keys and invalid values', () => {
    const current = createDefaultSettings(DEFAULT_PATH)
    const next = normalizeSettings(
      current,
      {
        language: 'fr',
        theme: 'midnight',
        downloadPath: '   ',
        maxConcurrentDownloads: 'many',
        speedLimitMbps: 3,
        notifyProgress: 'yes',
        notifyComplete: 1,
        autoCheckUpdates: null,
        unknownKey: 'ignored'
      },
      DEFAULT_PATH
    )

    expect(next).toEqual(current)
    expect(next).not.toHaveProperty('unknownKey')
  })

  it('clamps maxConcurrentDownloads into the supported range and rounds it', () => {
    const current = createDefaultSettings(DEFAULT_PATH)

    expect(
      normalizeSettings(current, { maxConcurrentDownloads: 0 }, DEFAULT_PATH).maxConcurrentDownloads
    ).toBe(MIN_CONCURRENT_LIMIT)
    expect(
      normalizeSettings(current, { maxConcurrentDownloads: 99 }, DEFAULT_PATH)
        .maxConcurrentDownloads
    ).toBe(MAX_CONCURRENT_LIMIT)
    expect(
      normalizeSettings(current, { maxConcurrentDownloads: 4.6 }, DEFAULT_PATH)
        .maxConcurrentDownloads
    ).toBe(5)
    expect(
      normalizeSettings(current, { maxConcurrentDownloads: Number.NaN }, DEFAULT_PATH)
        .maxConcurrentDownloads
    ).toBe(4)
    expect(
      normalizeSettings(current, { maxConcurrentDownloads: Number.POSITIVE_INFINITY }, DEFAULT_PATH)
        .maxConcurrentDownloads
    ).toBe(4)
  })

  it('only accepts the published speed limit presets', () => {
    const current = createDefaultSettings(DEFAULT_PATH)

    for (const speed of [0, 1, 2, 5, 10, 20, 50, 100] as const) {
      expect(
        normalizeSettings(current, { speedLimitMbps: speed }, DEFAULT_PATH).speedLimitMbps
      ).toBe(speed)
    }
    for (const speed of [-1, 3, 7, 25, 1000, '10'] as const) {
      expect(
        normalizeSettings(current, { speedLimitMbps: speed }, DEFAULT_PATH).speedLimitMbps
      ).toBe(0)
    }
  })

  it('rejects download paths that are too long', () => {
    const current = createDefaultSettings(DEFAULT_PATH)
    const tooLong = 'C:\\' + 'a'.repeat(MAX_DOWNLOAD_PATH_LENGTH)
    const next = normalizeSettings(current, { downloadPath: tooLong }, DEFAULT_PATH)

    expect(next.downloadPath).toBe(DEFAULT_PATH)
  })

  it('accepts a download path at the maximum length', () => {
    const current = createDefaultSettings(DEFAULT_PATH)
    const longest = 'C:\\' + 'a'.repeat(MAX_DOWNLOAD_PATH_LENGTH - 3)
    expect(longest).toHaveLength(MAX_DOWNLOAD_PATH_LENGTH)

    const next = normalizeSettings(current, { downloadPath: longest }, DEFAULT_PATH)
    expect(next.downloadPath).toBe(longest)
  })

  it('falls back to the default download path when the current one is empty', () => {
    const broken = { ...createDefaultSettings(DEFAULT_PATH), downloadPath: '' }
    const next = normalizeSettings(broken, {}, DEFAULT_PATH)

    expect(next.downloadPath).toBe(DEFAULT_PATH)
  })
})
