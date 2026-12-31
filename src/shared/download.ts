/** Shared download engine types. */

export type DownloadType = 'video' | 'audio'

export type VideoFormat = 'mp4' | 'mkv' | 'webm'
export type AudioFormat = 'mp3' | 'm4a' | 'flac' | 'wav' | 'opus'

export type VideoQuality = '2160p' | '1440p' | '1080p' | '720p' | '480p' | '360p' | '240p' | '144p'
export type AudioQuality = '320' | '256' | '192' | '128' | '96' | '64' | 'best' | 'worst'

export interface FormatOption {
  format: VideoFormat | AudioFormat
  quality: VideoQuality | AudioQuality
  displayName: string
  estimatedSize?: number
}

export interface DownloadSelection {
  type: DownloadType
  videoFormat?: VideoFormat
  audioFormat?: AudioFormat
  videoQuality?: VideoQuality
  audioQuality?: AudioQuality
  subtitleLangs: string[]
  autoTranslateTo?: string
  embedSubs: boolean
  embedThumbnail: boolean
  downloadPath: string
}

export interface DownloadMetadata {
  id: string
  title: string
  author: string
  duration: number
  thumbnailUrl: string
  webpageUrl: string
  formats: FormatOption[]
  selectedFormat: FormatOption
  isPlaylist: boolean
  playlistTitle?: string
  playlistIndex?: number
  playlistCount?: number
}

export type DownloadStatus =
  | 'pending'
  | 'queued'
  | 'fetching-metadata'
  | 'downloading'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'paused'

export interface DownloadJob {
  id: string
  metadata: DownloadMetadata
  selection: DownloadSelection
  status: DownloadStatus
  progress: number
  speed: number
  eta: number
  downloadedBytes: number
  totalBytes: number
  error?: string
  createdAt: number
  startedAt?: number
  completedAt?: number
  outputPath?: string
  partPath?: string
}

export interface QueueConfig {
  maxConcurrent: number
  speedLimit: number // bytes/sec, 0 = unlimited
}

export interface DownloadProgressEvent {
  jobId: string
  status: DownloadStatus
  progress: number
  speed: number
  eta: number
  downloadedBytes: number
  totalBytes: number
  error?: string
}

export interface DownloadCompleteEvent {
  jobId: string
  outputPath: string
  metadata: DownloadMetadata
}

export interface DownloadErrorEvent {
  jobId: string
  error: string
}

export const DEFAULT_QUEUE_CONFIG: QueueConfig = {
  maxConcurrent: 4,
  speedLimit: 0
}

export const SPEED_PRESETS = [
  { label: 'Unlimited', value: 0 },
  { label: '50 MB/s', value: 50 * 1024 * 1024 },
  { label: '20 MB/s', value: 20 * 1024 * 1024 },
  { label: '10 MB/s', value: 10 * 1024 * 1024 },
  { label: '5 MB/s', value: 5 * 1024 * 1024 },
  { label: '2 MB/s', value: 2 * 1024 * 1024 },
  { label: '1 MB/s', value: 1 * 1024 * 1024 }
] as const

export const DEFAULT_DOWNLOAD_SELECTION: DownloadSelection = {
  type: 'video',
  videoFormat: 'mp4',
  videoQuality: '1080p',
  subtitleLangs: [],
  embedSubs: true,
  embedThumbnail: true,
  downloadPath: ''
}