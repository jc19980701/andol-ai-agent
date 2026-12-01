import { ipcMain, BrowserWindow } from 'electron'
import { IpcChannels } from '../channels'

let mainWindow: BrowserWindow | null = null

export function setMainWindow(win: BrowserWindow) {
  mainWindow = win
}

export function getMainWindow() {
  return mainWindow && !mainWindow.isDestroyed() ? mainWindow : null
}

export function registerWindowHandler() {
  ipcMain.handle(IpcChannels.WINDOW_MINIMIZE, () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.minimize()
      return { success: true }
    }
    return { success: false }
  })

  ipcMain.handle(IpcChannels.WINDOW_MAXIMIZE, () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMaximized()) {
        mainWindow.unmaximize()
      } else {
        mainWindow.maximize()
      }
      return { success: true, data: mainWindow.isMaximized() }
    }
    return { success: false }
  })

  ipcMain.handle(IpcChannels.WINDOW_CLOSE, () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.close()
      return { success: true }
    }
    return { success: false }
  })

  ipcMain.handle(IpcChannels.WINDOW_TOGGLE_TOP, (_event, flag?: boolean) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const shouldTop = flag ?? !mainWindow.isAlwaysOnTop()
      mainWindow.setAlwaysOnTop(shouldTop)
      return { success: true, data: shouldTop }
    }
    return { success: false }
  })

  ipcMain.handle(IpcChannels.WINDOW_GET_STATE, () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const bounds = mainWindow.getBounds()
      return {
        success: true,
        data: {
          ...bounds,
          isMaximized: mainWindow.isMaximized(),
          isMinimized: mainWindow.isMinimized(),
          isAlwaysOnTop: mainWindow.isAlwaysOnTop(),
        },
      }
    }
    return { success: false }
  })
}
