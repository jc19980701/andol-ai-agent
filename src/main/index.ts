import { app, BrowserWindow, Menu } from 'electron'
import path from 'node:path'
import { appConfig } from './config/app.config'
import { MAIN_DIST, RENDERER_DIST, PUBLIC_DIR } from './utils/path'
import { logger } from './utils/logger'
import {
  registerAllIpcHandlers,
  setMainWindow,
  unregisterAllShortcuts,
  disposeTerminals,
} from './ipc'
import { createTray, destroyTray, setTrayWindow } from './tray'

// 开发服务器地址（由 vite-plugin-electron 注入）
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']

let mainWindow: BrowserWindow | null = null

/**
 * 创建主窗口
 */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: appConfig.width,
    height: appConfig.height,
    minWidth: appConfig.minWidth,
    minHeight: appConfig.minHeight,
    title: appConfig.title,
    icon: path.join(
      app.isPackaged ? RENDERER_DIST : PUBLIC_DIR,
      'favicon.ico',
    ),
    show: false,
    webPreferences: {
      preload: path.join(MAIN_DIST, 'src/preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  setMainWindow(mainWindow)
  setTrayWindow(mainWindow)

  // 准备好后显示窗口，避免白屏
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
    logger.info('主窗口已显示')
  })

  // 开发模式：加载开发服务器
  if (VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(VITE_DEV_SERVER_URL)
    // 自动打开 DevTools（开发模式）
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    // 生产模式：加载打包后的文件
    mainWindow.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }

  // 页面加载完成后通知渲染进程
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow?.webContents.send('main-process-message', new Date().toLocaleString())
  })

  // 新窗口改为在浏览器中打开
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    import('electron').then(({ shell }) => {
      shell.openExternal(url)
    })
    return { action: 'deny' }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

/**
 * 应用启动准备
 */
app.whenReady().then(() => {
  logger.info('应用启动中...')

  // 隐藏原生菜单栏（去掉 File Edit View 等英文菜单）
  Menu.setApplicationMenu(null)

  // 注册所有 IPC Handler
  registerAllIpcHandlers()

  createWindow()

  createTray()

  // macOS 应用激活时重新创建窗口
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })

  logger.info('应用启动完成')
})

/**
 * 所有窗口关闭后退出应用（macOS 除外）
 */
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

/**
 * 应用退出前清理
 */
app.on('before-quit', () => {
  unregisterAllShortcuts()
  disposeTerminals()
  destroyTray()
  logger.info('应用退出中...')
})

/**
 * 单实例锁（可选，如需单实例运行取消注释）
 */
// const gotTheLock = app.requestSingleInstanceLock()
// if (!gotTheLock) {
//   app.quit()
// } else {
//   app.on('second-instance', () => {
//     if (mainWindow) {
//       if (mainWindow.isMinimized()) mainWindow.restore()
//       mainWindow.focus()
//     }
//   })
// }
