/** Player state management — current track, queue, playback state. */
import type { PlayerState, PlayerTrack } from '@shared/player'
import { DEFAULT_VOLUME, DEFAULT_PLAYBACK_RATE } from '@shared/player'

export class PlayerStore {
  private _state: PlayerState = {
    currentTrack: null,
    queue: [],
    currentIndex: 0,
    isPlaying: false,
    isPaused: false,
    isStopped: true,
    currentTime: 0,
    duration: 0,
    volume: DEFAULT_VOLUME,
    playbackRate: DEFAULT_PLAYBACK_RATE,
    isFullscreen: false,
    error: undefined,
    position: 'video'
  }

  private listeners: Set<(state: PlayerState) => void> = new Set()

  get state(): PlayerState {
    return { ...this._state }
  }

  subscribe(listener: (state: PlayerState) => void): () => void {
    this.listeners.add(listener)
    listener(this._state)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private notify(): void {
    const state = this._state
    this.listeners.forEach(listener => listener(state))
  }

  loadTrack(track: PlayerTrack): void {
    this._state = {
      ...this._state,
      currentTrack: track,
      queue: [track],
      currentIndex: 0,
      isStopped: false,
      currentTime: 0,
      duration: track.duration,
      position: track.type === 'video' ? 'video' : 'audio',
      error: undefined
    }
    this.notify()
  }

  play(): void {
    if (!this._state.currentTrack) return
    this._state.isPlaying = true
    this._state.isPaused = false
    this._state.isStopped = false
    this.notify()
  }

  pause(): void {
    if (!this._state.isPlaying) return
    this._state.isPlaying = false
    this._state.isPaused = true
    this.notify()
  }

  stop(): void {
    this._state.isPlaying = false
    this._state.isPaused = false
    this._state.isStopped = true
    this._state.currentTime = 0
    this._state.duration = 0
    this.notify()
  }

  seek(time: number): void {
    if (!this._state.currentTrack) return
    this._state.currentTime = Math.max(0, Math.min(time, this._state.duration || 0))
    this.notify()
  }

  setVolume(volume: number): void {
    this._state.volume = Math.max(0, Math.min(1, volume))
    this.notify()
  }

  setPlaybackRate(rate: number): void {
    this._state.playbackRate = Math.max(0.25, Math.min(2.5, rate))
    this.notify()
  }

  updateTime(currentTime: number): void {
    if (this._state.currentTrack && !this._state.isPlaying && !this._state.isPaused) {
      // Don't update time while stopped
      return
    }
    this._state.currentTime = currentTime
  }

  setDuration(duration: number): void {
    this._state.duration = duration
    if (this._state.currentTrack) {
      this._state.currentTrack.duration = duration
    }
    this.notify()
  }

  setError(error: string | undefined): void {
    this._state.error = error
    this.notify()
  }

  setFullscreen(isFullscreen: boolean): void {
    this._state.isFullscreen = isFullscreen
    this.notify()
  }

  loadQueue(tracks: PlayerTrack[]): void {
    this._state.queue = tracks
    this._state.currentIndex = 0
    if (tracks.length > 0) {
      this._state.currentTrack = tracks[0] ?? null
      this._state.duration = tracks[0]?.duration ?? 0
      if (tracks[0]) {
        this._state.position = tracks[0].type === 'video' ? 'video' : 'audio'
      }
    }
    this.notify()
  }
}