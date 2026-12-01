/**
 * 本地文件 / 终端能力封装
 *
 * Electron 环境下通过 IPC 调用主进程真实读写文件与执行命令；
 * Web 预览环境下自动切换到内存模拟文件系统，保证界面功能可演示。
 */

export interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  size: number
  mtime: number
  ext: string
}

export interface IpcResult<T = unknown> {
  success: boolean
  data?: T
  message?: string
}

export interface ExecResult {
  stdout: string
  stderr: string
  code: number
  cwd: string
  elapsed?: number
}

type MockNode =
  | { type: 'dir'; children: Record<string, MockNode> }
  | { type: 'file'; content: string; mtime: number }

const MOCK_KEY = 'andol:mock-fs'
const MOCK_HOME = '/home/user'

export function isElectron() {
  return typeof window !== 'undefined' && !!window.api
}

function initialMockTree(): MockNode {
  return {
    type: 'dir',
    children: {
      home: {
        type: 'dir',
        children: {
          user: {
            type: 'dir',
            children: {
              'README.md': {
                type: 'file',
                mtime: Date.now() - 3600_000,
                content:
                  '# Andol 本地文件\n\n这是 Web 预览模式下的模拟文件。\n启动 Electron 客户端即可读写真实本地文件。\n',
              },
              'notes.txt': {
                type: 'file',
                mtime: Date.now() - 7200_000,
                content: '待办：\n1. 整理会议纪要\n2. 回复邮件\n3. 运行终端测试\n',
              },
              projects: {
                type: 'dir',
                children: {
                  andol: {
                    type: 'dir',
                    children: {
                      'package.json': {
                        type: 'file',
                        mtime: Date.now() - 86400_000,
                        content: '{\n  "name": "andol-demo",\n  "version": "1.0.0"\n}\n',
                      },
                    },
                  },
                },
              },
              downloads: {
                type: 'dir',
                children: {
                  'report.csv': {
                    type: 'file',
                    mtime: Date.now() - 172800_000,
                    content: 'date,value\n2026-11-28,128\n2026-11-29,156\n',
                  },
                },
              },
            },
          },
        },
      },
      tmp: { type: 'dir', children: {} },
    },
  }
}

let mockTree: MockNode
let mockCwd = MOCK_HOME

function loadMockTree() {
  if (mockTree) return mockTree
  try {
    const raw = localStorage.getItem(MOCK_KEY)
    mockTree = raw ? (JSON.parse(raw) as MockNode) : initialMockTree()
  } catch {
    mockTree = initialMockTree()
  }
  return mockTree
}

function saveMockTree() {
  try {
    localStorage.setItem(MOCK_KEY, JSON.stringify(mockTree))
  } catch {
    // 存储不可用时仅保留内存状态
  }
}

function normalizePath(target?: string) {
  const raw = (target || mockCwd).replace(/\\/g, '/')
  const absolute = raw.startsWith('/') ? raw : `/${raw}`
  const parts: string[] = []
  for (const part of absolute.split('/')) {
    if (!part || part === '.') continue
    if (part === '..') parts.pop()
    else parts.push(part)
  }
  return parts.length ? `/${parts.join('/')}` : '/'
}

function getNode(target: string): MockNode | null {
  const root = loadMockTree()
  if (target === '/') return root
  let node: MockNode = root
  for (const part of normalizePath(target).split('/').filter(Boolean)) {
    if (node.type !== 'dir' || !node.children[part]) return null
    node = node.children[part]
  }
  return node
}

function parentOf(target: string) {
  const normalized = normalizePath(target)
  const parts = normalized.split('/').filter(Boolean)
  const name = parts.pop() || ''
  return { parent: `/${parts.join('/')}`, name }
}

function toEntry(name: string, node: MockNode, target: string): FileEntry {
  return {
    name,
    path: target,
    isDirectory: node.type === 'dir',
    size: node.type === 'file' ? node.content.length : 0,
    mtime: node.type === 'file' ? node.mtime : Date.now(),
    ext: node.type === 'file' ? name.slice(name.lastIndexOf('.')).toLowerCase() : '',
  }
}

async function invoke<T>(channel: string, ...args: unknown[]): Promise<IpcResult<T>> {
  if (!window.api) return { success: false, message: '当前不是 Electron 环境' }
  try {
    return await window.api.invoke<IpcResult<T>>(channel, ...args)
  } catch (error) {
    return { success: false, message: (error as Error).message }
  }
}

export async function listFiles(dir?: string): Promise<IpcResult<{ cwd: string; entries: FileEntry[] }>> {
  if (isElectron()) {
    const result = await invoke<{ cwd?: string; entries?: FileEntry[] } | FileEntry[]>('file:list', dir)
    if (result.success && result.data) {
      const payload = result.data
      const entries = Array.isArray(payload) ? payload : payload.entries || []
      const cwd = Array.isArray(payload) ? dir || '' : payload.cwd || dir || ''
      return { success: true, data: { cwd, entries } }
    }
    return { success: false, message: result.message }
  }

  const target = normalizePath(dir)
  const node = getNode(target)
  if (!node || node.type !== 'dir') return { success: false, message: '目录不存在' }
  const entries = Object.entries(node.children)
    .map(([name, child]) => toEntry(name, child, `${target === '/' ? '' : target}/${name}`))
    .sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1
      return a.name.localeCompare(b.name, 'zh-CN')
    })
  return { success: true, data: { cwd: target, entries } }
}

export async function homePath(): Promise<string> {
  if (isElectron()) {
    const result = await invoke<string>('terminal:cwd')
    if (result.success && result.data) return result.data
  }
  return MOCK_HOME
}

export async function readFile(filePath: string): Promise<IpcResult<string>> {
  if (isElectron()) return invoke<string>('file:read', filePath)
  const node = getNode(normalizePath(filePath))
  if (!node) return { success: false, message: '文件不存在' }
  if (node.type === 'dir') return { success: false, message: '这是一个文件夹' }
  return { success: true, data: node.content }
}

export async function writeFile(filePath: string, content: string): Promise<IpcResult> {
  if (isElectron()) return invoke('file:write', filePath, content)

  const target = normalizePath(filePath)
  const { parent, name } = parentOf(target)
  let dir = getNode(parent)
  if (!dir || dir.type !== 'dir') return { success: false, message: '父目录不存在' }
  dir.children[name] = { type: 'file', content, mtime: Date.now() }
  saveMockTree()
  return { success: true }
}

export async function createFolder(parent: string, name: string): Promise<IpcResult<string>> {
  if (isElectron()) return invoke<string>('file:mkdir', parent, name)

  const dir = getNode(normalizePath(parent))
  const cleanName = name.trim()
  if (!dir || dir.type !== 'dir') return { success: false, message: '父目录不存在' }
  if (!cleanName || cleanName.includes('/')) return { success: false, message: '名称不合法' }
  if (dir.children[cleanName]) return { success: false, message: '同名项目已存在' }
  dir.children[cleanName] = { type: 'dir', children: {} }
  saveMockTree()
  return { success: true, data: `${normalizePath(parent)}/${cleanName}` }
}

export async function renameFile(filePath: string, newName: string): Promise<IpcResult<string>> {
  if (isElectron()) return invoke<string>('file:rename', filePath, newName)

  const target = normalizePath(filePath)
  const { parent, name } = parentOf(target)
  const dir = getNode(parent)
  const cleanName = newName.trim()
  if (!dir || dir.type !== 'dir' || !dir.children[name]) {
    return { success: false, message: '文件不存在' }
  }
  if (!cleanName || cleanName.includes('/')) return { success: false, message: '名称不合法' }
  if (dir.children[cleanName]) return { success: false, message: '同名项目已存在' }
  dir.children[cleanName] = dir.children[name]
  delete dir.children[name]
  saveMockTree()
  return { success: true, data: `${parent}/${cleanName}` }
}

export async function deleteFile(filePath: string): Promise<IpcResult> {
  if (isElectron()) return invoke('file:delete', filePath)

  const target = normalizePath(filePath)
  const { parent, name } = parentOf(target)
  const dir = getNode(parent)
  if (!dir || dir.type !== 'dir' || !dir.children[name]) {
    return { success: false, message: '文件不存在' }
  }
  delete dir.children[name]
  saveMockTree()
  return { success: true }
}

/** 选中的附件：保留文件名、真实路径与（图片专用）可预览 URL */
export interface AttachmentFile {
  name: string
  path: string
  previewUrl?: string
}

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp|svg)$/i

/**
 * 选择附件（支持图片预览）
 * - Electron：选文件后用 file:read-data-url 把图片读成 data URL
 * - Web：用 URL.createObjectURL 生成 blob URL，可直接预览
 */
export async function selectAttachments(): Promise<IpcResult<AttachmentFile[]>> {
  if (isElectron()) {
    const result = await invoke<string[]>('file:select')
    if (!result.success || !Array.isArray(result.data)) return { success: false, message: '已取消选择' }
    const files: AttachmentFile[] = []
    for (const filePath of result.data) {
      const name = filePath.split(/[\\/]/).pop() || filePath
      let previewUrl: string | undefined
      if (IMAGE_EXT.test(name)) {
        const data = await invoke<string>('file:read-data-url', filePath)
        if (data.success && data.data) previewUrl = data.data
      }
      files.push({ name, path: filePath, previewUrl })
    }
    return { success: true, data: files }
  }

  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.onchange = async () => {
      const fileList = Array.from(input.files || [])
      if (!fileList.length) {
        resolve({ success: false, message: '已取消选择' })
        return
      }
      const files: AttachmentFile[] = []
      for (const file of fileList) {
        const target = `${MOCK_HOME}/downloads/${file.name}`
        // 图片保留 blob URL 供预览，文本内容写入模拟文件系统
        if (IMAGE_EXT.test(file.name)) {
          files.push({ name: file.name, path: target, previewUrl: URL.createObjectURL(file) })
        } else {
          const content = await file.text()
          await writeFile(target, content)
          files.push({ name: file.name, path: target })
        }
      }
      resolve({ success: true, data: files })
    }
    input.click()
  })
}

export async function selectFile(): Promise<IpcResult<string[]>> {
  if (isElectron()) {
    const result = await invoke<string[]>('file:select')
    return result.success && Array.isArray(result.data)
      ? { success: true, data: result.data }
      : { success: false, message: '已取消选择' }
  }

  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.onchange = async () => {
      const files = Array.from(input.files || [])
      if (!files.length) {
        resolve({ success: false, message: '已取消选择' })
        return
      }
      const paths: string[] = []
      for (const file of files) {
        const content = await file.text()
        const target = `${MOCK_HOME}/downloads/${file.name}`
        await writeFile(target, content)
        paths.push(target)
      }
      resolve({ success: true, data: paths })
    }
    input.click()
  })
}

export async function selectFolder(): Promise<IpcResult<string>> {
  if (isElectron()) {
    const result = await invoke<string>('file:select-folder')
    return result.success && result.data
      ? { success: true, data: result.data }
      : { success: false, message: '已取消选择' }
  }
  return { success: true, data: MOCK_HOME }
}

export async function openPath(target: string): Promise<IpcResult> {
  if (isElectron()) return invoke('system:open-path', target)
  return { success: false, message: 'Web 预览模式无法打开系统资源管理器' }
}

export async function getTerminalCwd(): Promise<string> {
  if (isElectron()) {
    const result = await invoke<string>('terminal:cwd')
    if (result.success && result.data) return result.data
  }
  return mockCwd
}

async function mockExec(command: string): Promise<ExecResult> {
  const parts = command.trim().split(/\s+/)
  const cmd = parts[0]?.toLowerCase()
  const arg = parts.slice(1).join(' ')

  if (cmd === 'pwd') return { stdout: `${mockCwd}\n`, stderr: '', code: 0, cwd: mockCwd }
  if (cmd === 'whoami') return { stdout: 'andol\n', stderr: '', code: 0, cwd: mockCwd }
  if (cmd === 'date') return { stdout: `${new Date().toLocaleString()}\n`, stderr: '', code: 0, cwd: mockCwd }
  if (cmd === 'echo') return { stdout: `${arg}\n`, stderr: '', code: 0, cwd: mockCwd }
  if (cmd === 'help') {
    return {
      stdout:
        '可用命令：help, pwd, ls, cd, cat, echo, mkdir, touch, rm, whoami, date, clear\n提示：Electron 模式下可运行任意系统命令。\n',
      stderr: '',
      code: 0,
      cwd: mockCwd,
    }
  }

  if (cmd === 'ls' || cmd === 'dir') {
    const target = normalizePath(arg || mockCwd)
    const node = getNode(target)
    if (!node || node.type !== 'dir') return { stdout: '', stderr: `ls: 无法访问 '${arg}'\n`, code: 1, cwd: mockCwd }
    const names = Object.keys(node.children).sort()
    return { stdout: names.join('    ') + '\n', stderr: '', code: 0, cwd: mockCwd }
  }

  if (cmd === 'cd') {
    if (!arg || arg === '~') mockCwd = MOCK_HOME
    else {
      const target = normalizePath(arg.startsWith('/') ? arg : `${mockCwd}/${arg}`)
      const node = getNode(target)
      if (!node || node.type !== 'dir') {
        return { stdout: '', stderr: `cd: 目录不存在：${arg}\n`, code: 1, cwd: mockCwd }
      }
      mockCwd = target
    }
    return { stdout: '', stderr: '', code: 0, cwd: mockCwd }
  }

  if (cmd === 'cat' || cmd === 'type') {
    const target = normalizePath(arg.startsWith('/') ? arg : `${mockCwd}/${arg}`)
    const node = getNode(target)
    if (!node || node.type !== 'file') {
      return { stdout: '', stderr: `cat: 文件不存在：${arg}\n`, code: 1, cwd: mockCwd }
    }
    return { stdout: node.content, stderr: '', code: 0, cwd: mockCwd }
  }

  if (cmd === 'touch') {
    const result = await writeFile(`${mockCwd}/${arg}`, '')
    return result.success
      ? { stdout: '', stderr: '', code: 0, cwd: mockCwd }
      : { stdout: '', stderr: `${result.message}\n`, code: 1, cwd: mockCwd }
  }

  if (cmd === 'mkdir') {
    const result = await createFolder(mockCwd, arg)
    return result.success
      ? { stdout: '', stderr: '', code: 0, cwd: mockCwd }
      : { stdout: '', stderr: `${result.message}\n`, code: 1, cwd: mockCwd }
  }

  if (cmd === 'rm') {
    const result = await deleteFile(`${mockCwd}/${arg}`)
    return result.success
      ? { stdout: '', stderr: '', code: 0, cwd: mockCwd }
      : { stdout: '', stderr: `${result.message}\n`, code: 1, cwd: mockCwd }
  }

  return {
    stdout: '',
    stderr: `andol: 未找到命令：${cmd}。输入 help 查看可用命令。\n`,
    code: 127,
    cwd: mockCwd,
  }
}

export async function execCommand(command: string, cwd?: string): Promise<ExecResult> {
  if (isElectron()) {
    const result = await invoke<ExecResult>('terminal:exec', { command, cwd })
    if (result.success && result.data) return result.data
    return { stdout: '', stderr: `${result.message || '命令执行失败'}\n`, code: 1, cwd: cwd || mockCwd }
  }
  if (cwd) mockCwd = normalizePath(cwd)
  return await mockExec(command)
}

export async function cancelCommand(): Promise<IpcResult> {
  if (isElectron()) return invoke('terminal:cancel')
  return { success: false, message: '预览模式下命令立即返回，无需取消' }
}
