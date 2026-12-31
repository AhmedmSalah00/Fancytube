import type { MediaCard } from './types'

/** Uniqueness key for cards coming from different providers. */
export function cardKey(card: MediaCard): string {
  return `${card.kind}:${card.sourceId}`
}

/** Removes duplicate cards while keeping the first occurrence. */
export function dedupeCards(cards: readonly MediaCard[]): MediaCard[] {
  const seen = new Set<string>()
  const out: MediaCard[] = []
  for (const card of cards) {
    const key = cardKey(card)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(card)
  }
  return out
}

/**
 * Round-robin across provider lists (YouTube, then YouTube Music, and so on)
 * while dropping cards already seen from any list.
 */
export function interleaveUnique(lists: ReadonlyArray<readonly MediaCard[]>): MediaCard[] {
  const seen = new Set<string>()
  const out: MediaCard[] = []
  const cursors = lists.map(() => 0)
  let progressed = true

  while (progressed) {
    progressed = false
    for (let listIndex = 0; listIndex < lists.length; listIndex += 1) {
      const list = lists[listIndex]
      if (!list) continue
      let cursor = cursors[listIndex] ?? 0
      while (cursor < list.length) {
        const candidate = list[cursor]
        cursor += 1
        if (!candidate) continue
        const key = cardKey(candidate)
        if (seen.has(key)) continue
        seen.add(key)
        out.push(candidate)
        progressed = true
        break
      }
      cursors[listIndex] = cursor
    }
  }

  return out
}

/** Appends lists in order, dropping any card whose key was already collected. */
export function appendUnique(lists: ReadonlyArray<readonly MediaCard[]>): MediaCard[] {
  const seen = new Set<string>()
  const out: MediaCard[] = []
  for (const list of lists) {
    for (const card of list) {
      const key = cardKey(card)
      if (seen.has(key)) continue
      seen.add(key)
      out.push(card)
    }
  }
  return out
}

/**
 * Builds the mixed "All" feed: two videos, then a playlist, then a channel,
 * repeating until every list is exhausted. Inputs are expected to be de-duplicated.
 */
export function mixSearchSections(
  videos: readonly MediaCard[],
  playlists: readonly MediaCard[],
  channels: readonly MediaCard[]
): MediaCard[] {
  const seen = new Set<string>()
  const out: MediaCard[] = []
  const cursors = [0, 0, 0]
  const lists = [videos, playlists, channels]

  const takeFrom = (index: number): boolean => {
    const list = lists[index]
    if (!list) return false
    while ((cursors[index] ?? 0) < list.length) {
      const cursor = cursors[index] ?? 0
      cursors[index] = cursor + 1
      const card = list[cursor]
      if (!card) continue
      const key = cardKey(card)
      if (seen.has(key)) continue
      seen.add(key)
      out.push(card)
      return true
    }
    return false
  }

  while (
    (cursors[0] ?? 0) < videos.length ||
    (cursors[1] ?? 0) < playlists.length ||
    (cursors[2] ?? 0) < channels.length
  ) {
    let progressed = false
    if (takeFrom(0)) progressed = true
    if (takeFrom(0)) progressed = true
    if (takeFrom(1)) progressed = true
    if (takeFrom(2)) progressed = true
    if (!progressed) break
  }

  return out
}
