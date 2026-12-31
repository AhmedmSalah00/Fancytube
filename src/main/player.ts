/** Player model — Electron BrowserWindow for media playback. */
import { BrowserWindow, type BrowserWindowConstructorOptions } from 'electron'
import { join } from 'node:path'
import { PlayerStore } from './player-state'
import type { PlayerState, PlayerTrack } from '@shared/player'

export interface PlayerOptions {
  userDataPath: string
  onStateChange: (state: PlayerState) => void
  onTrackFinished: (trackId: string) => void
}

export class Player {
  private readonly store: PlayerStore
  private window: BrowserWindow | null = null
  private currentTrack: PlayerTrack | null = null
  private unsubscribe: (() => void) | null = null

  constructor(
    private readonly options: PlayerOptions,
    private readonly preloadPath: string
  ) {
    this.store = new PlayerStore()

    // Subscribe to state changes
    this.unsubscribe = this.store.subscribe(options.onStateChange)
  }

  async initialize(): Promise<void> {
    const windowOptions: BrowserWindowConstructorOptions = {
      width: 640,
      height: 360,
      minWidth: 320,
      minHeight: 180,
      show: false,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      webPreferences: {
        preload: this.preloadPath,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    }

    this.window = new BrowserWindow(windowOptions)

    this.window.on('closed', () => {
      this.window = null
    })

    // Load the player page
    const playerUrl = join(__dirname, '../renderer/index.html')
    await this.window.loadFile(playerUrl)

    // Listen for playback events from the player window
    this.window.webContents.on('ipc-message', (_event, channel, ...args) => {
      this.handlePlayerEvent(channel, args)
    })
  }

  private handlePlayerEvent(channel: string, args: unknown[]): void {
    switch (channel) {
      case 'player:playing':
        this.store.play()
        break
      case 'player:paused':
        this.store.pause()
        break
      case 'player:stopped':
        this.store.stop()
        break
      case 'player:seeked':
        if (typeof args[0] === 'number') {
          this.store.seek(args[0])
        }
        break
      case 'player:timeupdate':
        if (typeof args[0] === 'number') {
          this.store.updateTime(args[0])
        }
        break
      case 'player:finished':
        if (this.currentTrack) {
          this.options.onTrackFinished(this.currentTrack.id)
          this.store.stop()
        }
        break
      case 'player:error':
        if (typeof args[0] === 'string') {
          this.store.setError(args[0])
        }
        break
    }
  }

  async play(track: PlayerTrack): Promise<void> {
    this.currentTrack = track
    this.store.loadTrack(track)
    this.store.play()
    await this.showWindow()

    // Send track to player window
    this.window?.webContents.send('player:load-track', track)
  }

  async pause(): Promise<void> {
    this.store.pause()
    this.window?.webContents.send('player:pause')
  }

  async stop(): Promise<void> {
    this.store.stop()
    this.window?.webContents.send('player:stop')
  }

  async seek(time: number): Promise<void> {
    this.store.seek(time)
    this.window?.webContents.send('player:seek', time)
  }

  async setVolume(volume: number): Promise<void> {
    this.store.setVolume(volume)
    this.window?.webContents.send('player:volume', volume)
  }

  async setPlaybackRate(rate: number): Promise<void> {
    this.store.setPlaybackRate(rate)
    this.window?.webContents.send('player:rate', rate)
  }

  async toggleFullscreen(): Promise<void> {
    const isFullscreen = !this.store.state.isFullscreen
    this.store.setFullscreen(isFullscreen)
    this.window?.webContents.send('player:fullscreen', isFullscreen)

    if (this.window) {
      if (isFullscreen) {
        this.window.setFullScreen(true)
      } else {
        this.window.setFullScreen(false)
      }
    }
  }

  getState(): PlayerState {
    return this.store.state
  }

  subscribe(listener: (state: PlayerState) => void): () => void {
    return this.store.subscribe(listener)
  }

  private async showWindow(): Promise<void> {
    if (!this.window) return

    await this.window.show()
    this.window.focus()
  }

  close(): void {
    this.unsubscribe?.()
    this.window?.close()
    this.window = null
  }
}