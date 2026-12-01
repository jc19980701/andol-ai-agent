import { ipcMain, app, shell } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { IpcChannels } from '../channels'
import { appConfig } from '../../config/app.config'
import { logger } from '../../utils/logger'
import { getMainWindow } from './window.handler'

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

interface UpdateAsset {
  url?: string
  sha512?: string
}

interface UpdateManifest extends UpdateAsset {
  version: string
  notes?: string
  publishedAt?: string
  force?: boolean
  platforms?: Record<string, UpdateAsset>
}

function createState(): UpdateState {
  return {
    status: 'idle',
    currentVersion: app.getVersion(),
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

let state: UpdateState = createState()
let configuredUrl = appConfig.update.manifestUrl
let autoCheckEnabled = appConfig.update.autoCheck

function emitState() {
  getMainWindow()?.webContents.send(IpcChannels.UPDATE_STATE, { ...state })
}

function emitProgress(progress: number, transferred: number, total: number) {
  getMainWindow()?.webContents.send(IpcChannels.UPDATE_PROGRESS, { progress, transferred, total })
}

function setState(patch: Partial<UpdateState>) {
  state = { ...state, ...patch }
  emitState()
}

function compareVersions(a: string, b: string) {
  const normalize = (value: string) => value.replace(/^v/i, '').split(/[.-]/).map((part) => Number.parseInt(part, 10) || 0)
  const left = normalize(a)
  const right = normalize(b)
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const diff = (left[i] || 0) - (right[i] || 0)
    if (diff !== 0) return diff
  }
  return 0
}

function platformKey() {
  return `${process.platform}-${process.arch}`
}

function selectAsset(manifest: UpdateManifest): UpdateAsset {
  const platforms = manifest.platforms || {}
  return platforms[platformKey()] || platforms[process.platform] || manifest
}

async function loadManifest(url: string): Promise<UpdateManifest> {
  if (url.startsWith('file://')) {
    const filePath = fileURLToPath(url)
    const raw = await fs.promises.readFile(filePath, 'utf-8')
    return JSON.parse(raw) as UpdateManifest
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20_000)
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) throw new Error(`更新服务器返回 ${response.status}`)
    return (await response.json()) as UpdateManifest
  } finally {
    clearTimeout(timer)
  }
}

function updateDir() {
  const dir = path.join(appConfig.userDataPath, 'updates')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function assetFileName(assetUrl: string, version: string) {
  const fromUrl = path.basename(new URL(assetUrl).pathname)
  if (fromUrl && fromUrl !== '/') return fromUrl
  return `Andol-${version}-${platformKey()}.${process.platform === 'win32' ? 'exe' : 'dmg'}`
}

export function getUpdateState() {
  return { success: true, data: { ...state } }
}

/** 渲染进程同步更新源与自动检查偏好 */
export function configureUpdate(options: { url?: string; autoCheck?: boolean }) {
  if (typeof options.url === 'string') configuredUrl = options.url.trim()
  if (typeof options.autoCheck === 'boolean') autoCheckEnabled = options.autoCheck
  return { success: true, data: { url: configuredUrl, autoCheck: autoCheckEnabled } }
}

export function shouldAutoCheck() {
  return autoCheckEnabled && !!configuredUrl
}

/** 检查更新，可由设置页手动触发或启动后自动调用 */
export async function checkForUpdate(url?: string) {
  const source = url || configuredUrl
  if (!source) {
    setState({ status: 'error', error: '请先配置更新源地址' })
    return { success: false, message: '请先配置更新源地址' }
  }

  setState({
    status: 'checking',
    error: '',
    sourceUrl: source,
    latestVersion: '',
    notes: '',
    progress: 0,
    filePath: '',
  })

  try {
    const manifest = await loadManifest(source)
    if (!manifest?.version) throw new Error('更新清单缺少 version 字段')

    const hasUpdate = compareVersions(manifest.version, state.currentVersion) > 0
    setState({
      status: hasUpdate ? 'available' : 'up-to-date',
      latestVersion: manifest.version,
      notes: manifest.notes || '',
      publishedAt: manifest.publishedAt || '',
      force: !!manifest.force,
      error: '',
    })
    return { success: true, data: { ...state } }
  } catch (error) {
    const message = (error as Error).message || '检查更新失败'
    logger.error('检查更新失败', error)
    setState({ status: 'error', error: message })
    return { success: false, message }
  }
}

/** 下载更新包，保存至 userData/updates */
export async function downloadUpdate(assetUrl?: string) {
  const target = assetUrl || state.sourceUrl
  if (!target) {
    setState({ status: 'error', error: '没有可用的下载地址' })
    return { success: false, message: '没有可用的下载地址' }
  }

  setState({ status: 'downloading', error: '', progress: 0 })

  try {
    let downloadUrl = target
    let expectedHash = ''
    // 若传入的是清单地址，从中解析对应平台的安装包
    if (target.endsWith('.json') || target.startsWith('file://')) {
      try {
        const manifest = await loadManifest(target)
        const asset = selectAsset(manifest)
        if (!asset.url) throw new Error('更新清单中没有当前平台的安装包')
        downloadUrl = asset.url
        expectedHash = asset.sha512 || manifest.sha512 || ''
      } catch (error) {
        setState({ status: 'error', error: (error as Error).message })
        return { success: false, message: (error as Error).message }
      }
    }

    const fileName = assetFileName(downloadUrl, state.latestVersion || state.currentVersion)
    const destination = path.join(updateDir(), fileName)
    const response = await fetch(downloadUrl)
    if (!response.ok) throw new Error(`下载失败，服务器返回 ${response.status}`)

    const total = Number(response.headers.get('content-length')) || 0
    const writer = fs.createWriteStream(destination)
    let received = 0

    if (response.body) {
      const reader = response.body.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = Buffer.from(value)
        received += chunk.length
        if (!writer.write(chunk)) await once(writer, 'drain')
        const progress = total ? Math.min(99, Math.round((received / total) * 100)) : 0
        setState({ progress })
        emitProgress(progress, received, total)
      }
    }
    writer.end()
    await once(writer, 'finish')

    if (expectedHash) {
      const digest = createHash('sha512').update(await fs.promises.readFile(destination)).digest('base64')
      if (digest !== expectedHash) {
        await fs.promises.rm(destination, { force: true })
        throw new Error('安装包校验失败，已删除下载文件')
      }
    }

    setState({ status: 'downloaded', progress: 100, filePath: destination, error: '' })
    return { success: true, data: { ...state } }
  } catch (error) {
    const message = (error as Error).message || '下载更新失败'
    logger.error('下载更新失败', error)
    setState({ status: 'error', error: message })
    return { success: false, message }
  }
}

/** 打开安装包并完成更新 */
export async function installUpdate(filePath?: string) {
  const target = filePath || state.filePath
  if (!target || !fs.existsSync(target)) {
    setState({ status: 'error', error: '安装包不存在，请先下载' })
    return { success: false, message: '安装包不存在，请先下载' }
  }

  setState({ status: 'installing', error: '' })
  try {
    const result = await shell.openPath(target)
    if (result) throw new Error(result)

    // Windows 安装包需要用户确认；macOS 打开 dmg 后由用户拖拽安装
    if (process.platform === 'win32' || process.platform === 'linux') {
      setTimeout(() => app.quit(), 800)
    }
    return { success: true, message: '已打开安装包' }
  } catch (error) {
    const message = (error as Error).message || '安装更新失败'
    logger.error('安装更新失败', error)
    setState({ status: 'error', error: message })
    return { success: false, message }
  }
}

export function registerUpdateHandler() {
  ipcMain.handle(IpcChannels.UPDATE_CHECK, async (_event, url?: string) => checkForUpdate(url))
  ipcMain.handle(IpcChannels.UPDATE_DOWNLOAD, async (_event, url?: string) => downloadUpdate(url))
  ipcMain.handle(IpcChannels.UPDATE_INSTALL, async (_event, filePath?: string) => installUpdate(filePath))
  ipcMain.handle(IpcChannels.UPDATE_GET_STATE, () => getUpdateState())
  ipcMain.handle(IpcChannels.UPDATE_CONFIGURE, async (_event, options: { url?: string; autoCheck?: boolean }) =>
    configureUpdate(options),
  )
}
