/**
 * 版本更新能力封装
 * Electron 下走主进程 IPC；Web 预览下使用模拟流程方便验证界面。
 */

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'up-to-date'
  | 'downloading'
  | 'downloaded'
  | 'installing'
  | 'error'

export interface UpdateState {
  status: UpdateStatus
  currentVersion: string
  latestVersion: string
  notes: string
  publishedAt: string
  force: boolean
  progress: number
  filePath: string
  error: string
  sourceUrl: string
}

export interface IpcResult<T = unknown> {
  success: boolean
  data?: T
  message?: string
}

export interface UpdateProgress {
  progress: number
  transferred: number
  total: number
}

const STATE_CHANNEL = 'update:state'
const PROGRESS_CHANNEL = 'update:progress'

export function isDesktop() {
  return typeof window !== 'undefined' && !!window.api
}

function createState(): UpdateState {
  return {
    status: 'idle',
    currentVersion: '2.1.3',
    latestVersion: '',
    notes: '',
    publishedAt: '',
    force: false,
    progress: 0,
    filePath: '',
    error: '',
    sourceUrl: '',
  }
}

let mockState = createState()
const listeners = new Set<(state: UpdateState) => void>()

function emitMock(state: UpdateState) {
  mockState = state
  listeners.forEach((listener) => listener({ ...state }))
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function invoke<T>(channel: string, ...args: unknown[]): Promise<IpcResult<T>> {
  if (!window.api) return { success: false, message: '当前不是桌面端环境' }
  try {
    return await window.api.invoke<IpcResult<T>>(channel, ...args)
  } catch (error) {
    return { success: false, message: (error as Error).message }
  }
}

export function subscribeUpdate(listener: (state: UpdateState) => void) {
  listeners.add(listener)
  let unsubscribe: (() => void) | undefined
  if (isDesktop()) {
    unsubscribe = window.api?.on(STATE_CHANNEL, (payload) => listener(payload as UpdateState))
  }
  return () => {
    listeners.delete(listener)
    unsubscribe?.()
  }
}

export function subscribeProgress(listener: (progress: UpdateProgress) => void) {
  if (!isDesktop()) return () => {}
  return window.api?.on(PROGRESS_CHANNEL, (payload) => listener(payload as UpdateProgress)) || (() => {})
}

export async function configureUpdate(options: { url: string; autoCheck: boolean }): Promise<IpcResult> {
  if (isDesktop()) return invoke('update:configure', options)
  return { success: true }
}

export async function getUpdateState(): Promise<IpcResult<UpdateState>> {
  if (isDesktop()) return invoke<UpdateState>('update:get-state')
  return { success: true, data: { ...mockState } }
}

export async function checkUpdate(url: string): Promise<IpcResult<UpdateState>> {
  if (isDesktop()) return invoke<UpdateState>('update:check', url)

  if (!url.trim()) {
    emitMock({ ...mockState, status: 'error', error: '请先配置更新源地址' })
    return { success: false, message: '请先配置更新源地址' }
  }
  emitMock({ ...mockState, status: 'checking', error: '', sourceUrl: url })
  await wait(700)
  emitMock({
    ...mockState,
    status: 'available',
    latestVersion: '2.1.4',
    notes: '1. 新增版本更新功能\n2. 优化深色主题与字体缩放\n3. 修复若干界面细节',
    publishedAt: new Date().toISOString().slice(0, 10),
    error: '',
  })
  return { success: true, data: { ...mockState } }
}

export async function downloadUpdate(url?: string): Promise<IpcResult<UpdateState>> {
  if (isDesktop()) return invoke<UpdateState>('update:download', url)

  emitMock({ ...mockState, status: 'downloading', progress: 0, error: '' })
  for (let progress = 10; progress <= 100; progress += 10) {
    await wait(140)
    emitMock({ ...mockState, status: 'downloading', progress })
  }
  emitMock({
    ...mockState,
    status: 'downloaded',
    progress: 100,
    filePath: '/mock/updates/Andol-2.1.4-setup.exe',
  })
  return { success: true, data: { ...mockState } }
}

export async function installUpdate(filePath?: string): Promise<IpcResult> {
  if (isDesktop()) return invoke('update:install', filePath)

  emitMock({ ...mockState, status: 'installing' })
  await wait(500)
  emitMock({ ...mockState, status: 'idle' })
  return { success: true, message: '预览模式：已模拟安装' }
}
