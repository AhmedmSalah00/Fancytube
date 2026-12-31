export type SearchInput =
  { kind: 'empty' } | { kind: 'url'; url: string } | { kind: 'query'; query: string }

const EXPLICIT_PROTOCOL = /^https?:\/\//i

const HOST_WITH_OPTIONAL_SUFFIX =
  /^(?:localhost(?::\d{1,5})?|(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?::\d{1,5})?)(?:[/?#].*)?$/i

function normalizeHttpUrl(candidate: string): string | null {
  try {
    const parsed = new URL(candidate)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    if (parsed.hostname.length === 0) {
      return null
    }
    return parsed.toString()
  } catch {
    return null
  }
}

/**
 * Decides what the Home search bar should do:
 * - empty input -> hint
 * - a URL (with or without protocol) -> open in the built-in browser
 * - anything else -> default search query
 */
export function classifySearchInput(raw: string): SearchInput {
  const text = raw.trim()
  if (text.length === 0) {
    return { kind: 'empty' }
  }

  // Whitespace means natural language; URLs do not contain raw spaces.
  if (!/\s/.test(text)) {
    if (EXPLICIT_PROTOCOL.test(text)) {
      const url = normalizeHttpUrl(text)
      return url ? { kind: 'url', url } : { kind: 'query', query: text }
    }

    if (HOST_WITH_OPTIONAL_SUFFIX.test(text)) {
      const url = normalizeHttpUrl(`https://${text}`)
      if (url) {
        return { kind: 'url', url }
      }
    }
  }

  return { kind: 'query', query: text }
}
