/** Player page — library view and embedded player. Skeleton for M4. */
import { useEffect, useState } from 'react'
import { ipcRenderer } from 'electron'
import { IPC } from '@shared/ipc'
import type { PlayerState, PlayerTrack } from '@shared/player'
import type { DownloadJob } from '@shared/download'

export function PlayerPage() {
  const [state, setState] = useState<PlayerState>({
    currentTrack: null,
    queue: [],
    currentIndex: 0,
    isPlaying: false,
    isPaused: false,
    isStopped: true,
    currentTime: 0,
    duration: 0,
    volume: 1,
    playbackRate: 1,
    isFullscreen: false,
    position: 'video'
  })
  const [libraryItems, setLibraryItems] = useState<PlayerTrack[]>([])

  // Load library from download history
  useEffect(() => {
    void ipcRenderer
      .invoke(IPC.downloadHistory)
      .then((result: { inProgress: DownloadJob[]; completed: DownloadJob[] }) => {
        const tracks: PlayerTrack[] = result.completed.slice(0, 20).map((job: DownloadJob) => ({
          id: job.id,
          url: job.selection.downloadPath,
          type: 'video' as const,
          title: job.metadata.title,
          artist: job.metadata.author,
          duration: job.metadata.duration,
          size: 100 * 1024 * 1024, // placeholder - actual file size
          mimeType: 'video/mp4', // default assumption
          artworkUrl: undefined,
          isVaulted: false
        }))
        setLibraryItems(tracks)
      })
      .catch(() => {
        // Handle error gracefully
      })

    // Get initial player state
    void ipcRenderer.invoke(IPC.playerState)
      .then((initialState: { isPlaying: boolean; currentTime: number }) => {
        setState((prev) => ({
          ...prev,
          isPlaying: initialState.isPlaying,
          currentTime: initialState.currentTime
        }))
      })
  }, [])

  const loadTrack = (trackId: string) => {
    void ipcRenderer.invoke(IPC.playerLoad, trackId)
  }

  const togglePlay = () => {
    if (state.isPlaying) {
      void ipcRenderer.invoke(IPC.playerPause)
    } else {
      void ipcRenderer.invoke(IPC.playerPlay)
    }
  }

  const toggleQueue = () => {
    // UI state for queue panel
  }

  const toggleFullscreen = () => {
    void ipcRenderer.invoke(IPC.playerStop)
  }

  return (
    <div className="player-page">
      {/* Player View */}
      <div className="player-page__player-area">
        {state.currentTrack ? (
          <div className="player-view">
            <div className="player-view__media-placeholder">
              {/* Would render actual <video> or <audio> element */}
              <div className="player-view__placeholder-content">
                <h4>{state.currentTrack.title}</h4>
                <p>{state.currentTrack.artist}</p>
              </div>
            </div>

            <div className="player-controls">
              <button onClick={togglePlay} className="player-btn player-btn--primary">
                {state.isPlaying ? '⏸' : '▶'}
              </button>
              <div className="player-time">
                {formatTime(state.currentTime)} / {formatTime(state.duration)}
              </div>
              <input
                type="range"
                min={0}
                max={state.duration}
                value={state.currentTime}
                onChange={e => void ipcRenderer.invoke(IPC.playerSeek, Number(e.target.value))}
              />
              <button onClick={toggleQueue}>📋</button>
              <button onClick={toggleFullscreen}>⛶</button>
            </div>
          </div>
        ) : (
          <div className="player-placeholder">
            <h3>Select a track from the library</h3>
          </div>
        )}
      </div>

      {/* Library / Queue */}
      <div className="player-page__library">
        <h3>Library</h3>
        <div className="player-library">
          {libraryItems.map(track => (
            <div
              key={track.id}
              className={`player-library-item ${state.currentTrack?.id === track.id ? 'is-current' : ''}`}
              onClick={() => loadTrack(track.id)}
            >
              <div className="player-library-item__title">{track.title}</div>
              {track.artist && <div className="player-library-item__artist">{track.artist}</div>}
              <div className="player-library-item__duration">{formatTime(track.duration)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}