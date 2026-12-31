/** Shared Player types. */

export type MediaType = 'video' | 'audio'

export interface PlayerTrack {
  id: string // Download job ID or file path
  url: string // Local file URL or download URL
  type: MediaType
  title: string
  artist?: string
  album?: string
  duration: number
  size: number
  mimeType: string
  artworkUrl?: string
  isVaulted: boolean
}

export interface PlayerState {
  currentTrack: PlayerTrack | null
  queue: PlayerTrack[]
  currentIndex: number
  isPlaying: boolean
  isPaused: boolean
  isStopped: boolean
  currentTime: number
  duration: number
  volume: number
  playbackRate: number
  isFullscreen: boolean
  error?: string
  position: 'video' | 'audio'
}

export interface PlayerPosition {
  x: number
  y: number
}

export interface PlayerLoadRequest {
  trackId: string // Either download job ID or local file path
}

export interface PlayerPlayRequest {
  trackId: string
  startTime?: number
}

export interface PlayerQueue {
  tracks: PlayerTrack[]
  currentIndex: number
  shuffle: boolean
  repeat: 'off' | 'one' | 'all'
}

export const DEFAULT_VOLUME = 1
export const DEFAULT_PLAYBACK_RATE = 1
export const MAX_PLAYBACK_RATE = 2.5
export const MIN_PLAYBACK_RATE = 0.25
export const SEEK_PREVIEW_DURATION = 3000 // 3 seconds preview on hover