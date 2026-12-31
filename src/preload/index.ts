import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { FancytubeApi } from '@shared/api'
import type {
  BrowserPresentRequest,
  DownloadRequest,
  EmbeddedKey,
  EmbeddedState,
  NativeScope,
  ViewBounds
} from '@shared/browse'
import { IPC } from '@shared/ipc'
import type { AppSettings } from '@shared/types'
import type {
  DownloadCompleteEvent,
  DownloadErrorEvent,
  DownloadProgressEvent
} from '@shared/download'

function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, payload: unknown): void => {
    callback(payload as T)
  }
  ipcRenderer.on(channel, listener)
  return () => {
    ipcRenderer.removeListener(channel, listener)
  }
}

const api: FancytubeApi = {
  getBootstrap: () => ipcRenderer.invoke(IPC.appBootstrap),
  getAppInfo: () => ipcRenderer.invoke(IPC.appInfo),
  openExternal: (url: string) => ipcRenderer.invoke(IPC.appOpenExternal, url),
  completeOnboarding: () => ipcRenderer.invoke(IPC.onboardingComplete),
  updateSettings: (patch: Partial<AppSettings>) => ipcRenderer.invoke(IPC.settingsUpdate, patch),
  resetSettings: () => ipcRenderer.invoke(IPC.settingsReset),
  chooseDownloadFolder: () => ipcRenderer.invoke(IPC.dialogChooseDownloadFolder),
  checkForUpdates: () => ipcRenderer.invoke(IPC.updatesCheck),
  searchMedia: (query: string, scope: NativeScope) =>
    ipcRenderer.invoke(IPC.searchMedia, query, scope),
  browser: {
    present: (request: BrowserPresentRequest) => ipcRenderer.invoke(IPC.browserPresent, request),
    hide: (key: EmbeddedKey) => ipcRenderer.invoke(IPC.browserHide, key),
    setBounds: (key: EmbeddedKey, bounds: ViewBounds) =>
      ipcRenderer.invoke(IPC.browserSetBounds, key, bounds),
    navigate: (key: EmbeddedKey, url: string) => ipcRenderer.invoke(IPC.browserNavigate, key, url),
    goBack: (key: EmbeddedKey) => ipcRenderer.invoke(IPC.browserGoBack, key),
    goForward: (key: EmbeddedKey) => ipcRenderer.invoke(IPC.browserGoForward, key),
    reload: (key: EmbeddedKey) => ipcRenderer.invoke(IPC.browserReload, key),
    stop: (key: EmbeddedKey) => ipcRenderer.invoke(IPC.browserStop, key),
    onState: (callback: (state: EmbeddedState) => void) =>
      subscribe(IPC.browserStateChanged, callback),
    onDownloadRequest: (callback: (request: DownloadRequest) => void) =>
      subscribe(IPC.browserDownloadRequest, callback)
  },
  window: {
    minimize: () => ipcRenderer.invoke(IPC.windowMinimize),
    toggleMaximize: () => ipcRenderer.invoke(IPC.windowToggleMaximize),
    close: () => ipcRenderer.invoke(IPC.windowClose),
    isMaximized: () => ipcRenderer.invoke(IPC.windowIsMaximized),
    onMaximizedChange: (callback) => {
      const listener = (_event: IpcRendererEvent, value: unknown): void => {
        callback(value === true)
      }
      ipcRenderer.on(IPC.windowMaximizedChanged, listener)
      return () => {
        ipcRenderer.removeListener(IPC.windowMaximizedChanged, listener)
      }
    }
  },
  download: {
    start: (metadata, selection) => ipcRenderer.invoke(IPC.downloadStart, metadata, selection),
    pause: (jobId) => ipcRenderer.invoke(IPC.downloadPause, jobId),
    resume: (jobId) => ipcRenderer.invoke(IPC.downloadResume, jobId),
    cancel: (jobId) => ipcRenderer.invoke(IPC.downloadCancel, jobId),
    retry: (jobId) => ipcRenderer.invoke(IPC.downloadRetry, jobId),
    remove: (jobId, deleteFile) => ipcRenderer.invoke(IPC.downloadRemove, jobId, deleteFile),
    getQueueConfig: () => ipcRenderer.invoke(IPC.downloadStart, 'config'),
    updateQueueConfig: (config) => ipcRenderer.invoke(IPC.downloadStart, 'updateConfig', config),
    loadHistory: () => ipcRenderer.invoke(IPC.downloadHistory),
    clearHistory: () => ipcRenderer.invoke(IPC.downloadClearHistory),
    onProgress: (callback: (event: DownloadProgressEvent) => void) =>
      subscribe(IPC.downloadProgress, callback),
    onCompleted: (callback: (event: DownloadCompleteEvent) => void) =>
      subscribe(IPC.downloadCompleted, callback),
    onError: (callback: (event: DownloadErrorEvent) => void) =>
      subscribe(IPC.downloadError, callback)
  },
  vault: {
    getStatus: () => ipcRenderer.invoke(IPC.vaultStatus),
    setup: (request) => ipcRenderer.invoke(IPC.vaultSetup, request),
    unlock: (request) => ipcRenderer.invoke(IPC.vaultUnlock, request),
    lock: () => ipcRenderer.invoke(IPC.vaultLock),
    changePin: (request) => ipcRenderer.invoke(IPC.vaultChangePin, request),
    recover: (request) => ipcRenderer.invoke(IPC.vaultRecover, request),
    chooseFiles: () => ipcRenderer.invoke(IPC.vaultChooseFiles),
    exportFile: (fileId) => ipcRenderer.invoke(IPC.vaultExportFile, fileId),
    removeFile: (fileId, deleteFile) => ipcRenderer.invoke(IPC.vaultRemoveFile, fileId, deleteFile),
    onDeleteFile: (callback) => subscribe(IPC.vaultFileDeleted, callback)
  },
  player: {
    load: (trackId) => ipcRenderer.invoke(IPC.playerLoad, trackId),
    play: (trackId) => ipcRenderer.invoke(IPC.playerPlay, trackId),
    pause: () => ipcRenderer.invoke(IPC.playerPause),
    stop: () => ipcRenderer.invoke(IPC.playerStop),
    seek: (time) => ipcRenderer.invoke(IPC.playerSeek, time),
    setVolume: (volume) => ipcRenderer.invoke(IPC.playerSetVolume, volume),
    setPlaybackRate: (rate) => ipcRenderer.invoke(IPC.playerSetRate, rate),
    loadLibrary: () => ipcRenderer.invoke(IPC.playerLoadLibrary),
    getState: () => ipcRenderer.invoke(IPC.playerState),
    onStateChange: (callback) => subscribe(IPC.playerState, callback)
  }
}

contextBridge.exposeInMainWorld('fancytube', api)