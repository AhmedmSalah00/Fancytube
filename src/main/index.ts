import { join } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, shell, type IpcMainInvokeEvent } from 'electron'
import { IPC, REPOSITORY_URL } from '@shared/ipc'
import type { AppInfo, BootstrapData, UpdateCheckResult } from '@shared/types'
import { AppStateStore } from './state-store'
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

function getStore(): AppStateStore {
  if (!stateStore) {
    throw new Error('State store is not initialised yet.')
  }
  return stateStore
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
    if (mainWindow === window) mainWindow = null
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
