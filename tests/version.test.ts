import { describe, expect, it } from 'vitest'
import { compareVersions } from '@shared/version'

describe('compareVersions', () => {
  it('treats equivalent versions as equal', () => {
    expect(compareVersions('1.0.0', '1.0.0')).toBe(0)
    expect(compareVersions('v1.2.3', '1.2.3')).toBe(0)
    expect(compareVersions('1.2', '1.2.0')).toBe(0)
    expect(compareVersions('1.2.0+build.7', '1.2.0')).toBe(0)
    expect(compareVersions(' 1.2.3 ', '1.2.3')).toBe(0)
  })

  it('compares numeric segments numerically', () => {
    expect(compareVersions('0.2.0', '0.1.0')).toBe(1)
    expect(compareVersions('0.1.0', '0.2.0')).toBe(-1)
    expect(compareVersions('1.10.0', '1.9.0')).toBe(1)
    expect(compareVersions('2.0.0', '10.0.0')).toBe(-1)
  })

  it('sorts pre-releases before the final release', () => {
    expect(compareVersions('1.0.0', '1.0.0-beta.1')).toBe(1)
    expect(compareVersions('1.0.0-beta.1', '1.0.0')).toBe(-1)
    expect(compareVersions('1.0.0-beta.2', '1.0.0-beta.1')).toBe(1)
    expect(compareVersions('1.0.0-beta.1', '1.0.0-beta.2')).toBe(-1)
    expect(compareVersions('1.0.0-alpha', '1.0.0-alpha')).toBe(0)
  })

  it('tolerates malformed segments as zero', () => {
    expect(compareVersions('1.x.0', '1.0.0')).toBe(0)
    expect(compareVersions('', '0.0.0')).toBe(0)
  })
})
