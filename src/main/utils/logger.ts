import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'

class Logger {
  private logDir: string
  private logFile: string
  private fileAvailable: boolean = true

  constructor() {
    this.logDir = path.join(app.getPath('userData'), 'logs')
    this.logFile = path.join(this.logDir, `app-${new Date().toISOString().slice(0, 10)}.log`)
    this.ensureDir()
  }

  private ensureDir() {
    try {
      if (!fs.existsSync(this.logDir)) {
        fs.mkdirSync(this.logDir, { recursive: true })
      }
    } catch {
      this.fileAvailable = false
    }
  }

  private write(level: string, message: string) {
    if (!this.fileAvailable) return
    try {
      const timestamp = new Date().toISOString()
      const logLine = `[${timestamp}] [${level}] ${message}\n`
      fs.appendFileSync(this.logFile, logLine)
    } catch {
      // 文件写入失败（如沙箱/权限问题），降级为只 console 输出
      this.fileAvailable = false
    }
  }

  info(message: string) {
    this.write('INFO', message)
    console.log(`[INFO] ${message}`)
  }

  warn(message: string) {
    this.write('WARN', message)
    console.warn(`[WARN] ${message}`)
  }

  error(message: string, error?: unknown) {
    const errMsg = error instanceof Error ? error.stack || error.message : String(error)
    this.write('ERROR', `${message}\n${errMsg}`)
    console.error(`[ERROR] ${message}`, error)
  }
}

export const logger = new Logger()
