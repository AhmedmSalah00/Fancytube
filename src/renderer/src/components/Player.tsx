/** Player component — video/audio player with library and controls. */
import React, { useEffect, useRef, useState } from 'react'
import { useAppStore } from '../store/appStore'
import { ipcRenderer } from 'electron'
import { IPC } from '@shared/ipc'
import type { DownloadJob } from '@shared/download'

export function Player() {
  const { embeddedState, browserTarget, route } = useAppStore()
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(1)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showQueue, setShowQueue] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [seekPreviewTime, setSeekPreviewTime] = useState<number | null>(null)

  // Load media from the library when the player opens
  // TODO: Implement based on M4 spec
  return (
    <div className="player-container">
      <div className="player-controls">
        <button onClick={() => {}} aria-label="Previous">⏮</button>
        <button onClick={() => {}} aria-label="Play/Pause">⏸</button>
        <button onClick={() => {}} aria-label="Next">⏭</button>
        <div className="time-display">00:00 / 00:00</div>
        <input
          type="range"
          min={0}
          max={duration}
          value={currentTime}
          onChange={(e) => setSeekPreviewTime(Number(e.target.value))}
          onMouseUp={(e) => {
            if (videoRef.current) videoRef.current.currentTime = Number(e.target.value)
          }}
        />
        <button onClick={() => setShowQueue(!showQueue)} aria-label="Queue">📋</button>
        <button onClick={() => setIsFullscreen(!isFullscreen)} aria-label="Fullscreen">⛶</button>
      </div>
      {showQueue && (
        <div className="queue-panel">
          {/* Queue items go here */}
        </div>
      )}
    </div>
  )
}