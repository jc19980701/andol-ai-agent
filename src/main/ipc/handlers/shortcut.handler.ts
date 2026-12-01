import { ipcMain, globalShortcut } from 'electron'
import { IpcChannels } from '../channels'
import { logger } from '../../utils/logger'

const registeredShortcuts = new Map<string, () => void>()

export function registerShortcutHandler() {
  ipcMain.handle(IpcChannels.SHORTCUT_REGISTER, (_event, accelerator: string) => {
    try {
      if (registeredShortcuts.has(accelerator)) {
        globalShortcut.unregister(accelerator)
      }

      const success = globalShortcut.register(accelerator, () => {
        // 快捷键触发后发送事件给渲染进程
        // 这里可以通过 mainWindow.webContents.send 发送
        logger.info(`快捷键触发: ${accelerator}`)
      })

      if (success) {
        registeredShortcuts.set(accelerator, () => {})
        logger.info(`快捷键注册成功: ${accelerator}`)
        return { success: true }
      } else {
        logger.warn(`快捷键注册失败: ${accelerator}`)
        return { success: false, message: '快捷键注册失败，可能已被占用' }
      }
    } catch (error) {
      logger.error('注册快捷键异常', error)
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.SHORTCUT_UNREGISTER, (_event, accelerator: string) => {
    try {
      if (registeredShortcuts.has(accelerator)) {
        globalShortcut.unregister(accelerator)
        registeredShortcuts.delete(accelerator)
        logger.info(`快捷键已注销: ${accelerator}`)
        return { success: true }
      }
      return { success: false, message: '快捷键未注册' }
    } catch (error) {
      logger.error('注销快捷键异常', error)
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.SHORTCUT_GET_ALL, () => {
    return {
      success: true,
      data: Array.from(registeredShortcuts.keys()),
    }
  })
}

/**
 * 应用退出时注销所有快捷键
 */
export function unregisterAllShortcuts() {
  globalShortcut.unregisterAll()
  registeredShortcuts.clear()
  logger.info('所有快捷键已注销')
}
