import { describe, expect, it } from 'vitest'
import { classifySearchInput } from '@shared/search'

describe('classifySearchInput', () => {
  it('treats empty and whitespace-only input as empty', () => {
    expect(classifySearchInput('')).toEqual({ kind: 'empty' })
    expect(classifySearchInput('   \t\n ')).toEqual({ kind: 'empty' })
  })

  it('keeps plain words as a trimmed search query', () => {
    expect(classifySearchInput('  lofi beats  ')).toEqual({ kind: 'query', query: 'lofi beats' })
    expect(classifySearchInput('single')).toEqual({ kind: 'query', query: 'single' })
  })

  it('recognises explicit http and https URLs', () => {
    expect(classifySearchInput('https://www.youtube.com/watch?v=abc123')).toEqual({
      kind: 'url',
      url: 'https://www.youtube.com/watch?v=abc123'
    })
    expect(classifySearchInput('http://example.com')).toEqual({
      kind: 'url',
      url: 'http://example.com/'
    })
  })

  it('adds https to bare hosts and IP addresses', () => {
    expect(classifySearchInput('youtube.com/watch?v=abc')).toEqual({
      kind: 'url',
      url: 'https://youtube.com/watch?v=abc'
    })
    expect(classifySearchInput('localhost:3000')).toEqual({
      kind: 'url',
      url: 'https://localhost:3000/'
    })
    expect(classifySearchInput('192.168.1.10:8080/file')).toEqual({
      kind: 'url',
      url: 'https://192.168.1.10:8080/file'
    })
    expect(classifySearchInput('music.youtube.com')).toEqual({
      kind: 'url',
      url: 'https://music.youtube.com/'
    })
  })

  it('does not treat non-http schemes as browser URLs', () => {
    expect(classifySearchInput('ftp://example.com/file.zip')).toEqual({
      kind: 'query',
      query: 'ftp://example.com/file.zip'
    })
    expect(classifySearchInput('javascript:alert(1)')).toEqual({
      kind: 'query',
      query: 'javascript:alert(1)'
    })
    expect(classifySearchInput('file:///C:/secret.txt')).toEqual({
      kind: 'query',
      query: 'file:///C:/secret.txt'
    })
  })

  it('does not classify sentences with spaces as URLs', () => {
    expect(classifySearchInput('visit example.com today')).toEqual({
      kind: 'query',
      query: 'visit example.com today'
    })
    expect(classifySearchInput('what is 8.8.8.8')).toEqual({
      kind: 'query',
      query: 'what is 8.8.8.8'
    })
  })

  it('falls back to a query for malformed hosts', () => {
    expect(classifySearchInput('not a url')).toEqual({ kind: 'query', query: 'not a url' })
    expect(classifySearchInput('example')).toEqual({ kind: 'query', query: 'example' })
    expect(classifySearchInput('http://')).toEqual({ kind: 'query', query: 'http://' })
  })
})
