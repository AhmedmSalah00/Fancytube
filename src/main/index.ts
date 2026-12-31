import { join } from 'node:path'
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  shell,
  type IpcMainInvokeEvent,
  type WebContents
} from 'electron'
import {
  buildChromeUserAgent,
  isEmbeddedKey,
  isHttpUrl,
  isValidBounds,
  isValidPresentRequest
} from '@shared/browse'
import { IPC, REPOSITORY_URL } from '@shared/ipc'
import type { AppInfo, BootstrapData, UpdateCheckResult } from '@shared/types'
import type { DownloadMetadata, DownloadSelection, QueueConfig } from '@shared/download'
import { EmbeddedBrowser } from './embedded-browser'
import { SearchService } from './search-service'
import { AppStateStore } from './state-store'
import { DownloadEngine } from './download-engine'
import { checkForUpdates } from './updater'

app.setName('Fancytube')
if (process.platform === 'win32') {
  app.setAppUserModelId('com.ahmedmsalah.fancytube')
}

const gotSingleInstanceLock = app.requestSingleInstanceLock()
if (!gotSingleInstanceLock) {
  app.quit()
}

let mainWindow: BrowserWindow | null = null
let stateStore: AppStateStore | null = null
let ipcRegistered = false
let searchService: SearchService | null = null
let embeddedBrowser: EmbeddedBrowser | null = null

function getStore(): AppStateStore {
  if (!stateStore) {
    throw new Error('State store is not initialised yet.')
  }
  return stateStore
}

function isMainRendererSender(event: { sender: WebContents }): boolean {
  return Boolean(mainWindow && !mainWindow.isDestroyed() && event.sender === mainWindow.webContents)
}

function getSearchService(): SearchService {
  if (!searchService) {
    if (!mainWindow || mainWindow.isDestroyed()) {
      throw new Error('Main window is not ready.')
    }
    searchService = new SearchService({
      session: mainWindow.webContents.session,
      userAgent: buildChromeUserAgent(process.versions.chrome)
    })
  }
  return searchService
}

function getEmbeddedBrowser(): EmbeddedBrowser | null {
  if (embeddedBrowser) return embeddedBrowser
  if (!mainWindow || mainWindow.isDestroyed()) return null
  embeddedBrowser = new EmbeddedBrowser({
    window: mainWindow,
    preloadPath: join(__dirname, '../preload/embedded.js'),
    userAgent: buildChromeUserAgent(process.versions.chrome),
    onState: (state) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(IPC.browserStateChanged, state)
      }
    },
    onDownloadRequest: (request) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(IPC.browserDownloadRequest, request)
      }
    }
  })
  return embeddedBrowser
}

function getRendererUrl(): string | undefined {
  return process.env.ELECTRON_RENDERER_URL
}

function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function isInternalUrl(rawUrl: string): boolean {
  const devUrl = getRendererUrl()
  if (devUrl && rawUrl.startsWith(devUrl)) return true
  return rawUrl.startsWith('file://')
}

function getAppInfo(): AppInfo {
  return {
    version: app.getVersion(),
    repositoryUrl: REPOSITORY_URL,
    isPackaged: app.isPackaged,
    platform: process.platform
  }
}

function windowFromEvent(event: IpcMainInvokeEvent): BrowserWindow | null {
  return BrowserWindow.fromWebContents(event.sender)
}

function getWindowIconPath(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'icons', 'fancytube.ico')
    : join(app.getAppPath(), 'resources', 'icons', 'fancytube.ico')
}

function sendMaximizedState(window: BrowserWindow): void {
  if (!window.isDestroyed()) {
    window.webContents.send(IPC.windowMaximizedChanged, window.isMaximized())
  }
}

function registerIpcHandlers(): void {
  if (ipcRegistered) return
  ipcRegistered = true

  ipcMain.handle(IPC.appBootstrap, (): BootstrapData => {
    const store = getStore()
    return {
      settings: store.getSettings(),
      onboardingComplete: store.getOnboardingComplete(),
      appInfo: getAppInfo()
    }
  })

  ipcMain.handle(IPC.appInfo, (): AppInfo => getAppInfo())

  ipcMain.handle(IPC.appOpenExternal, async (_event, rawUrl: unknown): Promise<boolean> => {
    if (typeof rawUrl !== 'string' || !isSafeExternalUrl(rawUrl)) return false
    await shell.openExternal(rawUrl)
    return true
  })

  ipcMain.handle(IPC.onboardingComplete, (): void => {
    getStore().completeOnboarding()
  })

  ipcMain.handle(IPC.settingsUpdate, (_event, patch: unknown) => getStore().updateSettings(patch))

  ipcMain.handle(IPC.settingsReset, () => getStore().resetSettings())

  ipcMain.handle(IPC.dialogChooseDownloadFolder, async (event): Promise<string | null> => {
    const window = windowFromEvent(event)
    const options = {
      title: 'Choose download folder',
      properties: ['openDirectory', 'createDirectory'] as Array<'openDirectory' | 'createDirectory'>
    }
    const result = window
      ? await dialog.showOpenDialog(window, options)
      : await dialog.showOpenDialog(options)
    return result.canceled ? null : (result.filePaths[0] ?? null)
  })

  ipcMain.handle(IPC.updatesCheck, (): Promise<UpdateCheckResult> => checkForUpdates())

  ipcMain.handle(IPC.windowMinimize, (event): void => {
    windowFromEvent(event)?.minimize()
  })

  ipcMain.handle(IPC.windowToggleMaximize, (event): void => {
    const window = windowFromEvent(event)
    if (!window) return
    if (window.isMaximized()) {
      window.unmaximize()
    } else {
      window.maximize()
    }
  })

  ipcMain.handle(IPC.windowClose, (event): void => {
    windowFromEvent(event)?.close()
  })

  ipcMain.handle(IPC.windowIsMaximized, (event): boolean => {
    return windowFromEvent(event)?.isMaximized() ?? false
  })

  ipcMain.handle(IPC.searchMedia, (event, rawQuery: unknown, rawScope: unknown) => {
    if (!isMainRendererSender(event)) {
      throw new Error('Search requests are only accepted from the Fancytube window.')
    }
    return getSearchService().search(rawQuery, rawScope)
  })

  ipcMain.handle(IPC.browserPresent, (event, payload: unknown): boolean => {
    if (!isMainRendererSender(event) || !isValidPresentRequest(payload)) return false
    return getEmbeddedBrowser()?.present(payload) ?? false
  })

  ipcMain.handle(IPC.browserHide, (event, rawKey: unknown): void => {
    if (!isMainRendererSender(event) || !isEmbeddedKey(rawKey)) return
    embeddedBrowser?.hide(rawKey)
  })

  ipcMain.handle(IPC.browserSetBounds, (event, rawKey: unknown, rawBounds: unknown): void => {
    if (!isMainRendererSender(event) || !isEmbeddedKey(rawKey) || !isValidBounds(rawBounds)) {
      return
    }
    embeddedBrowser?.setBounds(rawKey, rawBounds)
  })

  ipcMain.handle(IPC.browserNavigate, (event, rawKey: unknown, rawUrl: unknown): boolean => {
    if (!isMainRendererSender(event) || !isEmbeddedKey(rawKey) || !isHttpUrl(rawUrl)) {
      return false
    }
    return getEmbeddedBrowser()?.navigate(rawKey, rawUrl) ?? false
  })

  ipcMain.handle(IPC.browserGoBack, (event, rawKey: unknown): void => {
    if (!isMainRendererSender(event) || !isEmbeddedKey(rawKey)) return
    embeddedBrowser?.goBack(rawKey)
  })

  ipcMain.handle(IPC.browserGoForward, (event, rawKey: unknown): void => {
    if (!isMainRendererSender(event) || !isEmbeddedKey(rawKey)) return
    embeddedBrowser?.goForward(rawKey)
  })

  ipcMain.handle(IPC.browserReload, (event, rawKey: unknown): void => {
    if (!isMainRendererSender(event) || !isEmbeddedKey(rawKey)) return
    embeddedBrowser?.reload(rawKey)
  })

  ipcMain.handle(IPC.browserStop, (event, rawKey: unknown): void => {
    if (!isMainRendererSender(event) || !isEmbeddedKey(rawKey)) return
    embeddedBrowser?.stop(rawKey)
  })

  // Sent by the dedicated embedded preload. The manager checks that the sender
  // is one of its own WebContentsViews and re-validates the payload.
  ipcMain.on(IPC.embeddedDownloadClick, (event, payload: unknown) => {
    embeddedBrowser?.handleDownloadClick(event.sender.id, payload)
  })

  // Download engine IPC
  const downloadEngine = new DownloadEngine({
    userDataPath: app.getPath('userData'),
    onProgress: (event) => mainWindow?.webContents.send(IPC.downloadProgress, event),
    onComplete: (event) => mainWindow?.webContents.send(IPC.downloadCompleted, event),
    onError: (event) => mainWindow?.webContents.send(IPC.downloadError, event)
  })

  ipcMain.handle(IPC.downloadStart, async (_event, metadataOrConfig: unknown, selection: unknown) => {
    if (metadataOrConfig === 'config') return downloadEngine.getQueueConfig()
    if (typeof metadataOrConfig === 'string' && metadataOrConfig === 'updateConfig') {
      return downloadEngine.updateQueueConfig(selection as Partial<QueueConfig>)
    }
    if (typeof metadataOrConfig === 'object' && typeof selection === 'object') {
      return downloadEngine.start(metadataOrConfig as DownloadMetadata, selection as DownloadSelection)
    }
    return null
  })

  ipcMain.handle(IPC.downloadPause, (_event, jobId: unknown) => {
    if (typeof jobId === 'string') void downloadEngine.pause(jobId)
  })

  ipcMain.handle(IPC.downloadResume, (_event, jobId: unknown) => {
    if (typeof jobId === 'string') void downloadEngine.resume(jobId)
  })

  ipcMain.handle(IPC.downloadCancel, (_event, jobId: unknown) => {
    if (typeof jobId === 'string') void downloadEngine.cancel(jobId)
  })

  ipcMain.handle(IPC.downloadRetry, (_event, jobId: unknown) => {
    if (typeof jobId === 'string') void downloadEngine.retry(jobId)
  })

  ipcMain.handle(IPC.downloadRemove, (_event, jobId: unknown, deleteFile: unknown) => {
    if (typeof jobId === 'string' && typeof deleteFile === 'boolean') {
      void downloadEngine.remove(jobId, deleteFile)
    }
  })

  ipcMain.handle(IPC.downloadHistory, () => {
    // TODO: Load from SQLite database
    return { inProgress: [], completed: [] }
  })

  ipcMain.handle(IPC.downloadClearHistory, () => {
    // TODO: Clear database
  })
}

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1100,
    minHeight: 720,
    show: false,
    frame: false,
    backgroundColor: '#0b0d13',
    title: 'Fancytube',
    icon: getWindowIconPath(),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  })

  mainWindow = window

  window.once('ready-to-show', () => {
    if (!window.isDestroyed()) window.show()
  })

  window.on('maximize', () => sendMaximizedState(window))
  window.on('unmaximize', () => sendMaximizedState(window))
  window.on('closed', () => {
    if (mainWindow === window) {
      mainWindow = null
      embeddedBrowser?.destroy()
      embeddedBrowser = null
      searchService = null
    }
  })

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  window.webContents.on('will-navigate', (event, url) => {
    if (isInternalUrl(url)) return
    event.preventDefault()
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url)
    }
  })

  const devUrl = getRendererUrl()
  if (devUrl) {
    void window.loadURL(devUrl)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.on('second-instance', () => {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
})

void app.whenReady().then(() => {
  const defaultDownloadPath = join(app.getPath('downloads'), 'Fancytube')
  stateStore = new AppStateStore(join(app.getPath('userData'), 'state.json'), defaultDownloadPath)
  registerIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
