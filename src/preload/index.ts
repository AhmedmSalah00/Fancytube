import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { FancytubeApi } from '@shared/api'
import { IPC } from '@shared/ipc'
import type { AppSettings } from '@shared/types'

const api: FancytubeApi = {
  getBootstrap: () => ipcRenderer.invoke(IPC.appBootstrap),
  getAppInfo: () => ipcRenderer.invoke(IPC.appInfo),
  openExternal: (url: string) => ipcRenderer.invoke(IPC.appOpenExternal, url),
  completeOnboarding: () => ipcRenderer.invoke(IPC.onboardingComplete),
  updateSettings: (patch: Partial<AppSettings>) => ipcRenderer.invoke(IPC.settingsUpdate, patch),
  resetSettings: () => ipcRenderer.invoke(IPC.settingsReset),
  chooseDownloadFolder: () => ipcRenderer.invoke(IPC.dialogChooseDownloadFolder),
  checkForUpdates: () => ipcRenderer.invoke(IPC.updatesCheck),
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
  }
}

contextBridge.exposeInMainWorld('fancytube', api)
