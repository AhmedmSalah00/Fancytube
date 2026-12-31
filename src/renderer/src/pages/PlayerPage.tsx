/** Player page — library view and embedded player. */
import React, { useState, useEffect } from 'react'
import { useAppStore } from '../store/appStore'
import { ipcRenderer } from 'electron'
import { IPC } from '@shared/ipc'
import type { DownloadJob } from '@shared/download'
import { PlayerControls } from './components/PlayerControls'

export function PlayerPage() {
  const { embeddedState, browserTarget, route } = useAppStore()
  const [queueOpen, setQueueOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [libraryItems, setLibraryItems] = useState<DownloadJob[]>([])

  // Load library when player opens
  useEffect(() => {
    if (route !== 'player') return
    // TODO: Fetch from SQLite/database via IPC
    ipcRenderer.invoke(IPC.downloadHistory).then(result => {
      setLibraryItems(result.completed.slice(0, 12))
    })
  }, [route])

  const toggleQueue = () => setQueueOpen(!queueOpen)
  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen)
    ipcRenderer.invoke(IPC.windowToggleMaximize)
  }

  const playItem = (job: DownloadJob) => {
    // Navigate to player with media loaded
    ipcRenderer.invoke(IPC.playerLoad, job.id)
  }

  return (
    <div className={`player-page ${isFullscreen ? 'is-fullscreen' : ''}`}>
      <div className="player-page__player-area">
        {/* Video/Audio player will be embedded here via WebContentsView */}
        <div className="player-placeholder" />
      </div>

      <PlayerControls onToggleQueue={toggleQueue} onToggleFullscreen={toggleFullscreen} />

      {queueOpen && (
        <div className="player-page__queue">
          <h3>Queue</h3>
          {libraryItems.map(job => (
            <div key={job.id} className="queue-item" onClick={() => playItem(job)}>
              <span>{job.metadata.title}</span>
              <span>{formatDuration(job.metadata.duration)}</span>
            </div>
          ))}
          {/* Add more queue items as needed */}
        </div>
      )}
    </div>
  )
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}