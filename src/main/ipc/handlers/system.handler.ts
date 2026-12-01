import { ipcMain, shell, Notification, app } from 'electron'
import path from 'node:path'
import { IpcChannels } from '../channels'
import { logger } from '../../utils/logger'

export function registerSystemHandler() {
  ipcMain.handle(IpcChannels.SYSTEM_OPEN_URL, async (_event, url: string) => {
    try {
      await shell.openExternal(url)
      return { success: true }
    } catch (error) {
      logger.error('打开外链失败', error)
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.SYSTEM_OPEN_PATH, async (_event, targetPath: string) => {
    try {
      const result = await shell.openPath(targetPath)
      if (result) {
        return { success: false, message: result }
      }
      return { success: true }
    } catch (error) {
      logger.error('打开路径失败', error)
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(
    IpcChannels.SYSTEM_NOTIFY,
    async (_event, options: { title: string; body: string; silent?: boolean }) => {
      try {
        if (!Notification.isSupported()) {
          return { success: false, message: '当前系统不支持通知' }
        }
        const notification = new Notification({
          title: options.title,
          body: options.body,
          silent: options.silent,
          icon: path.join(app.getAppPath(), 'build/icons/icon.png'),
        })
        notification.show()
        return { success: true }
      } catch (error) {
        logger.error('发送通知失败', error)
        return { success: false, message: (error as Error).message }
      }
    },
  )
}
