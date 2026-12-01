import { ipcMain } from 'electron'
import { IpcChannels } from '../channels'
import { storeDefaults } from '../../config/store.config'
import { logger } from '../../utils/logger'

// 内存存储（简单实现，生产环境建议使用 electron-store）
const memoryStore: Record<string, unknown> = { ...storeDefaults }

export function registerStoreHandler() {
  ipcMain.handle(IpcChannels.STORE_GET, async (_event, key: string) => {
    try {
      // 支持点号分隔的嵌套 key，如 "modelConfig.apiKey"
      const value = getNestedValue(memoryStore, key)
      return { success: true, data: value }
    } catch (error) {
      logger.error('读取 Store 失败', error)
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.STORE_SET, async (_event, key: string, value: unknown) => {
    try {
      setNestedValue(memoryStore, key, value)
      return { success: true }
    } catch (error) {
      logger.error('写入 Store 失败', error)
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.STORE_DELETE, async (_event, key: string) => {
    try {
      delete memoryStore[key]
      return { success: true }
    } catch (error) {
      logger.error('删除 Store 失败', error)
      return { success: false, message: (error as Error).message }
    }
  })
}

function getNestedValue(obj: Record<string, unknown>, key: string): unknown {
  const keys = key.split('.')
  let result: unknown = obj
  for (const k of keys) {
    if (result && typeof result === 'object' && k in (result as Record<string, unknown>)) {
      result = (result as Record<string, unknown>)[k]
    } else {
      return undefined
    }
  }
  return result
}

function setNestedValue(obj: Record<string, unknown>, key: string, value: unknown) {
  const keys = key.split('.')
  let target: Record<string, unknown> = obj
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i]
    if (!(k in target) || typeof target[k] !== 'object' || target[k] === null) {
      target[k] = {}
    }
    target = target[k] as Record<string, unknown>
  }
  target[keys[keys.length - 1]] = value
}
