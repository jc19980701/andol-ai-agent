import { ipcMain, dialog } from 'electron'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { IpcChannels } from '../channels'
import { logger } from '../../utils/logger'

const MAX_TEXT_SIZE = 5 * 1024 * 1024

interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  size: number
  mtime: number
  ext: string
}

function describeEntry(target: string): FileEntry {
  const stat = fs.statSync(target)
  return {
    name: path.basename(target),
    path: target,
    isDirectory: stat.isDirectory(),
    size: stat.size,
    mtime: stat.mtimeMs,
    ext: stat.isDirectory() ? '' : path.extname(target).toLowerCase(),
  }
}

function normalizeDir(target?: string) {
  const resolved = target ? path.resolve(target) : os.homedir()
  if (!fs.existsSync(resolved)) throw new Error(`目录不存在：${resolved}`)
  if (!fs.statSync(resolved).isDirectory()) throw new Error(`不是目录：${resolved}`)
  return resolved
}

export function registerFileHandler() {
  ipcMain.handle(IpcChannels.FILE_READ, async (_event, filePath: string) => {
    try {
      const absolute = path.resolve(filePath)
      if (!fs.existsSync(absolute)) {
        return { success: false, message: '文件不存在' }
      }
      const stat = fs.statSync(absolute)
      if (stat.size > MAX_TEXT_SIZE) {
        return { success: false, message: '文件超过 5MB，暂不支持文本预览' }
      }
      const content = fs.readFileSync(absolute, 'utf-8')
      return { success: true, data: content }
    } catch (error) {
      logger.error('读取文件失败', error)
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.FILE_WRITE, async (_event, filePath: string, content: string) => {
    try {
      const absolute = path.resolve(filePath)
      const dir = path.dirname(absolute)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }
      fs.writeFileSync(absolute, content, 'utf-8')
      return { success: true }
    } catch (error) {
      logger.error('写入文件失败', error)
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.FILE_LIST, async (_event, target?: string) => {
    try {
      const cwd = normalizeDir(target)
      const names = fs.readdirSync(cwd)
      const data = names
        .map((name) => {
          try {
            return describeEntry(path.join(cwd, name))
          } catch {
            return null
          }
        })
        .filter((item): item is FileEntry => item !== null)
        .sort((a, b) => {
          if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1
          return a.name.localeCompare(b.name, 'zh-CN')
        })
      return { success: true, data, cwd }
    } catch (error) {
      logger.error('浏览目录失败', error)
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.FILE_STAT, async (_event, target: string) => {
    try {
      const absolute = path.resolve(target)
      if (!fs.existsSync(absolute)) return { success: false, message: '路径不存在' }
      return { success: true, data: describeEntry(absolute) }
    } catch (error) {
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.FILE_EXISTS, async (_event, target: string) => {
    try {
      return { success: true, data: fs.existsSync(path.resolve(target)) }
    } catch (error) {
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.FILE_MKDIR, async (_event, parent: string, name: string) => {
    try {
      const dir = normalizeDir(parent)
      const cleanName = name.trim()
      if (!cleanName || cleanName.includes('/') || cleanName.includes('\\')) {
        return { success: false, message: '文件夹名称不合法' }
      }
      const target = path.join(dir, cleanName)
      if (fs.existsSync(target)) return { success: false, message: '同名文件夹已存在' }
      fs.mkdirSync(target)
      return { success: true, data: target }
    } catch (error) {
      logger.error('新建文件夹失败', error)
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.FILE_RENAME, async (_event, target: string, newName: string) => {
    try {
      const absolute = path.resolve(target)
      if (!fs.existsSync(absolute)) return { success: false, message: '路径不存在' }
      const cleanName = newName.trim()
      if (!cleanName || cleanName.includes('/') || cleanName.includes('\\')) {
        return { success: false, message: '名称不合法' }
      }
      const destination = path.join(path.dirname(absolute), cleanName)
      if (destination === absolute) return { success: true, data: absolute }
      if (fs.existsSync(destination)) return { success: false, message: '同名文件已存在' }
      fs.renameSync(absolute, destination)
      return { success: true, data: destination }
    } catch (error) {
      logger.error('重命名失败', error)
      return { success: false, message: (error as Error).message }
    }
  })

  // 读取文件为 Data URL（用于图片预览）
  ipcMain.handle(IpcChannels.FILE_READ_DATA_URL, async (_event, filePath: string) => {
    try {
      const absolute = path.resolve(filePath)
      const stat = fs.statSync(absolute)
      if (!stat.isFile()) return { success: false, message: '不是文件' }
      if (stat.size > MAX_TEXT_SIZE) return { success: false, message: '文件过大，无法预览' }
      const ext = path.extname(absolute).slice(1).toLowerCase()
      const mimeMap: Record<string, string> = {
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        gif: 'image/gif',
        webp: 'image/webp',
        bmp: 'image/bmp',
        svg: 'image/svg+xml',
      }
      const mime = mimeMap[ext]
      if (!mime) return { success: false, message: '不支持的图片格式' }
      const base64 = fs.readFileSync(absolute).toString('base64')
      return { success: true, data: `data:${mime};base64,${base64}` }
    } catch (error) {
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle(IpcChannels.FILE_SELECT, async (_event, options?: Electron.OpenDialogOptions) => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      ...options,
    })
    if (result.canceled || result.filePaths.length === 0) {
      return { success: false }
    }
    return { success: true, data: result.filePaths }
  })

  ipcMain.handle(IpcChannels.FILE_SELECT_FOLDER, async (_event, options?: Electron.OpenDialogOptions) => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      ...options,
    })
    if (result.canceled || result.filePaths.length === 0) {
      return { success: false }
    }
    return { success: true, data: result.filePaths[0] }
  })

  // 删除文件/文件夹（文件夹递归删除）
  ipcMain.handle(IpcChannels.FILE_DELETE, async (_event, target: string) => {
    try {
      const absolute = path.resolve(target)
      if (fs.existsSync(absolute)) {
        const stat = fs.statSync(absolute)
        if (stat.isDirectory()) fs.rmSync(absolute, { recursive: true, force: true })
        else fs.unlinkSync(absolute)
      }
      return { success: true }
    } catch (error) {
      logger.error('删除失败', error)
      return { success: false, message: (error as Error).message }
    }
  })
}
