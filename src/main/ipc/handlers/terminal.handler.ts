import { ipcMain } from 'electron'
import { exec, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { IpcChannels } from '../channels'
import { logger } from '../../utils/logger'

interface TerminalSession {
  id: string
  cwd: string
  previousCwd?: string
  child?: ChildProcess
}

interface ExecOptions {
  sessionId?: string
  command: string
  cwd?: string
}

const sessions = new Map<string, TerminalSession>()

function getSession(id = 'default'): TerminalSession {
  let session = sessions.get(id)
  if (!session) {
    session = { id, cwd: os.homedir() }
    sessions.set(id, session)
  }
  return session
}

function resolveTarget(cwd: string, target?: string) {
  if (!target || target === '~') return os.homedir()
  let value = target.trim()
  if (value.startsWith('~/') || value.startsWith('~\\')) {
    value = path.join(os.homedir(), value.slice(2))
  }
  return path.isAbsolute(value) ? value : path.resolve(cwd, value)
}

function isDirectory(target: string) {
  try {
    return fs.statSync(target).isDirectory()
  } catch {
    return false
  }
}

/** 退出应用时结束所有正在运行的命令 */
export function disposeTerminals() {
  for (const session of sessions.values()) {
    if (session.child && !session.child.killed) session.child.kill()
  }
  sessions.clear()
}

/**
 * 终端 Handler
 * 通过 shell 执行单条命令，并维护每个会话的当前工作目录。
 * 这是本地桌面应用能力，仅在 Electron 主进程中可用。
 */
export function registerTerminalHandler() {
  // 获取 / 设置工作目录
  ipcMain.handle(IpcChannels.TERMINAL_CWD, async (_event, options?: { sessionId?: string; cwd?: string }) => {
    try {
      const session = getSession(options?.sessionId)
      if (options?.cwd) {
        const target = resolveTarget(session.cwd, options.cwd)
        if (!isDirectory(target)) return { success: false, message: `目录不存在：${target}` }
        session.previousCwd = session.cwd
        session.cwd = target
      }
      return { success: true, data: session.cwd }
    } catch (error) {
      return { success: false, message: (error as Error).message }
    }
  })

  // 终止当前会话正在执行的命令
  ipcMain.handle(IpcChannels.TERMINAL_CANCEL, async (_event, sessionId = 'default') => {
    const session = sessions.get(sessionId)
    if (!session?.child || session.child.killed) {
      return { success: false, message: '当前没有正在执行的命令' }
    }
    session.child.kill()
    return { success: true }
  })

  // 执行命令
  ipcMain.handle(IpcChannels.TERMINAL_EXEC, async (_event, options: ExecOptions) => {
    const session = getSession(options.sessionId)
    if (options.cwd) {
      const target = resolveTarget(session.cwd, options.cwd)
      if (isDirectory(target)) session.cwd = target
    }

    const command = (options.command || '').trim()
    if (!command) return { success: true, data: { stdout: '', stderr: '', code: 0, cwd: session.cwd } }

    // cd 需要改变主进程会话目录，不能只在子 shell 中生效
    const cdMatch = command.match(/^cd(?:\s+(.*))?$/i)
    if (cdMatch) {
      const targetArg = cdMatch[1]?.trim()
      if (!targetArg || targetArg === '~') {
        session.previousCwd = session.cwd
        session.cwd = os.homedir()
      } else if (targetArg === '-') {
        const previous = session.previousCwd || session.cwd
        session.previousCwd = session.cwd
        session.cwd = previous
      } else {
        const target = resolveTarget(session.cwd, targetArg)
        if (!isDirectory(target)) {
          return {
            success: true,
            data: { stdout: '', stderr: `cd: 目录不存在：${targetArg}\n`, code: 1, cwd: session.cwd },
          }
        }
        session.previousCwd = session.cwd
        session.cwd = target
      }
      return { success: true, data: { stdout: '', stderr: '', code: 0, cwd: session.cwd } }
    }

    const startedAt = Date.now()
    try {
      const result = await new Promise<{ stdout: string; stderr: string; code: number }>((resolve) => {
        const child = exec(
          command,
          {
            cwd: session.cwd,
            encoding: 'utf8',
            maxBuffer: 2 * 1024 * 1024,
            timeout: 60_000,
            windowsHide: true,
            env: { ...process.env },
          },
          (error, stdout, stderr) => {
            session.child = undefined
            const code =
              typeof error?.code === 'number' ? error.code : error ? 1 : 0
            resolve({
              stdout: stdout || '',
              stderr: stderr || (error ? `${error.message}\n` : ''),
              code,
            })
          },
        )
        session.child = child
      })

      return {
        success: true,
        data: { ...result, cwd: session.cwd, elapsed: Date.now() - startedAt },
      }
    } catch (error) {
      logger.error('终端命令执行失败', error)
      return { success: false, message: (error as Error).message }
    }
  })
}
