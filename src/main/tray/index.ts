import { Tray, Menu, nativeImage, BrowserWindow, app } from 'electron'
import path from 'node:path'
import { APP_ROOT } from '../utils/path'
import { logger } from '../utils/logger'

let tray: Tray | null = null
let mainWindow: BrowserWindow | null = null

export function setTrayWindow(win: BrowserWindow) {
  mainWindow = win
}

/**
 * 创建系统托盘
 */
export function createTray() {
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, 'icons', 'icon.png')
    : path.join(APP_ROOT, 'build', 'icons', 'icon.png')
  let trayIcon = nativeImage.createFromPath(iconPath)

  // 如果找不到图标，使用默认占位
  if (trayIcon.isEmpty()) {
    trayIcon = nativeImage.createEmpty()
    logger.warn('托盘图标未找到，使用空图标')
  }

  tray = new Tray(trayIcon)
  tray.setToolTip('Andol')

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => {
        if (mainWindow) {
          if (mainWindow.isMinimized()) mainWindow.restore()
          mainWindow.show()
          mainWindow.focus()
        }
      },
    },
    {
      label: '置顶窗口',
      type: 'checkbox',
      checked: false,
      click: (item) => {
        if (mainWindow) {
          mainWindow.setAlwaysOnTop(item.checked)
        }
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.quit()
      },
    },
  ])

  tray.setContextMenu(contextMenu)

  // 点击托盘图标显示/隐藏主窗口
  tray.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide()
      } else {
        mainWindow.show()
        mainWindow.focus()
      }
    }
  })

  logger.info('托盘创建成功')
}

/**
 * 销毁托盘
 */
export function destroyTray() {
  if (tray) {
    tray.destroy()
    tray = null
  }
}
