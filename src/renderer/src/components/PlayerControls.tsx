/** Player controls — play/pause, seek, volume, speed, queue, fullscreen. */
import React, { useState, useRef } from 'react'
import { useAppStore } from '../store/appStore'
import { ipcRenderer } from 'electron'
import { IPC } from '@shared/ipc'

export function PlayerControls({ onToggleQueue, onToggleFullscreen }: {
  onToggleQueue: () => void
  onToggleFullscreen: () => void
}) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(1)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [seekPreviewTime, setSeekPreviewTime] = useState<number | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)

  // TODO: Connect to actual media source from M4
  const play = () => {
    setIsPlaying(true)
    // Call IPC to start/resume playback
    ipcRenderer.invoke(IPC.playerPlay)
  }

  const pause = () => {
    setIsPlaying(false)
    ipcRenderer.invoke(IPC.playerPause)
  }

  const seek = (time: number) => {
    setCurrentTime(time)
    if (videoRef.current) videoRef.current.currentTime = time
    // Send seek request to main
    ipcRenderer.invoke(IPC.playerSeek, time)
  }

  const setVolume = (v: number) => {
    setVolume(Math.max(0, Math.min(1, v)))
    // Send volume to main
    ipcRenderer.invoke(IPC.playerSetVolume, v)
  }

  const setPlaybackRate = (rate: number) => {
    setPlaybackRate(Math.max(0.1, Math.min(4, rate)))
    // Send rate to main
    ipcRenderer.invoke(IPC.playerSetRate, rate)
  }

  return (
    <div className="player-controls">
      <div className="player-controls__primary">
        <button onClick={() => {}} aria-label="Previous">⏮</button>
        <button onClick={isPlaying ? pause : play} aria-label="Play/Pause">⏸</button>
        <button onClick={() => {}} aria-label="Next">⏭</button>
      </div>

      <div className="player-controls__time">
        <span>{formatTime(currentTime)}</span>
        <input
          type="range"
          min={0}
          max={duration}
          value={currentTime}
          onChange={(e) => setSeekPreviewTime(Number(e.target.value))}
          onMouseUp={(e) => {
            const time = Number(e.target.value)
            seek(time)
            setSeekPreviewTime(null)
          }}
        />
        <span>{formatTime(duration)}</span>
      </div>

      <div className="player-controls__secondary">
        <button onClick={onToggleQueue} aria-label="Queue">📋</button>
        <button onClick={onToggleFullscreen} aria-label="Fullscreen">⛶</button>
      </div>
    </div>
  )