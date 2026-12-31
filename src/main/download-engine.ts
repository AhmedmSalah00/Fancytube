/** Download engine - job queue, pipeline, yt-dlp wrapper. Stub for M3 scaffolding.
 * TODO: Implement full download pipeline with yt-dlp/ffmpeg.
 */
import type { DownloadJob, DownloadMetadata, DownloadSelection, DownloadProgressEvent, DownloadCompleteEvent, DownloadErrorEvent, QueueConfig } from '@shared/download'
import { DEFAULT_QUEUE_CONFIG } from '@shared/download'

export interface DownloadEngineOptions {
  userDataPath: string
  onProgress: (event: DownloadProgressEvent) => void
  onComplete: (event: DownloadCompleteEvent) => void
  onError: (event: DownloadErrorEvent) => void
}

export class DownloadEngine {
  private readonly jobs = new Map<string, DownloadJob>()
  private queueConfig: QueueConfig = { ...DEFAULT_QUEUE_CONFIG }

  constructor(options: DownloadEngineOptions) {
    // Store for future yt-dlp callbacks (progress, complete, error)
    // Using options to initialize the downloader
    void options.onProgress
    void options.onComplete
    void options.onError
    void options.userDataPath
  }

  async start(metadata: DownloadMetadata, selection: DownloadSelection): Promise<string> {
    const id = crypto.randomUUID()
    const job: DownloadJob = {
      id,
      metadata,
      selection: { ...selection, downloadPath: selection.downloadPath || '', subtitleLangs: [], embedSubs: true, embedThumbnail: true },
      status: 'pending',
      progress: 0,
      speed: 0,
      eta: 0,
      downloadedBytes: 0,
      totalBytes: 0,
      createdAt: Date.now()
    }
    this.jobs.set(id, job)
    // TODO: Implement actual download via yt-dlp, invoking onProgress/onComplete/onError
    return id
  }

  async pause(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId)
    if (!job) return
    job.status = 'paused'
  }

  async resume(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId)
    if (!job) return
    job.status = 'queued'
    this.schedule(jobId)
  }

  async cancel(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId)
    if (!job) return
    job.status = 'cancelled'
    this.jobs.delete(jobId)
  }

  async retry(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId)
    if (!job) return
    job.status = 'queued'
    job.error = undefined
    this.schedule(jobId)
  }

  async remove(jobId: string, _deleteFile: boolean): Promise<void> {
    this.jobs.delete(jobId)
    // TODO: Handle file deletion if deleteFile is true
  }

  getQueueConfig(): QueueConfig {
    return { ...this.queueConfig }
  }

  updateQueueConfig(config: Partial<QueueConfig>): QueueConfig {
    this.queueConfig = { ...this.queueConfig, ...config }
    return this.getQueueConfig()
  }

  private schedule(_jobId: string): void {
    // TODO: Implement job scheduling logic
  }
}
