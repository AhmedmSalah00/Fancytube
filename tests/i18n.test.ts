import { describe, expect, it } from 'vitest'
import { ar } from '../src/renderer/src/i18n/locales/ar'
import { en } from '../src/renderer/src/i18n/locales/en'

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)].map((match) => match[1] ?? '').sort()
}

describe('translations', () => {
  it('English and Arabic define exactly the same keys', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })

  it('every translation is a non-empty string', () => {
    for (const [locale, table] of [
      ['en', en],
      ['ar', ar]
    ] as const) {
      for (const [key, value] of Object.entries(table)) {
        expect(typeof value, `${locale}:${key}`).toBe('string')
        expect(value.trim().length, `${locale}:${key}`).toBeGreaterThan(0)
      }
    }
  })

  it('keeps interpolation placeholders aligned between locales', () => {
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      expect(placeholders(ar[key]), key).toEqual(placeholders(en[key]))
    }
  })
})
