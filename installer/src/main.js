const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron')
const fs = require('fs')
const path = require('path')
const { execFileSync, execSync } = require('child_process')

// 支持命令行参数、环境变量、或编译期常量指定卸载模式
// NSIS 单文件包会吞掉 argv，所以卸载器单独打包时写入 ANDOL_MODE 常量
const isUninstall =
  process.argv.includes('--uninstall') ||
  process.env.ANDOL_INSTALLER_MODE === 'uninstall' ||
  '__ANDOL_MODE__' === 'uninstall'
const APP_NAME = 'Andol'
const APP_VERSION = '1.0.0'
const REG_KEY = `Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${APP_NAME}`
const START_MENU = path.join(
  process.env.APPDATA || '',
  'Microsoft',
  'Windows',
  'Start Menu',
  'Programs',
  APP_NAME
)

let mainWindow = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 960,
    height: 620,
    frame: false,
    resizable: false,
    transparent: false,
    backgroundColor: '#ffffff',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, 'icons', 'icon.ico'),
  })

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'), {
    query: { mode: isUninstall ? 'uninstall' : 'install' },
  })
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  app.quit()
})

// 获取安装器信息
ipcMain.handle('get-info', () => ({
  appName: APP_NAME,
  version: APP_VERSION,
  mode: isUninstall ? 'uninstall' : 'install',
  defaultInstallDir: path.join(process.env.LOCALAPPDATA || 'C:\\', 'Programs', APP_NAME),
}))

// 检查目标目录中是否有正在运行的程序（占用文件会导致复制失败）
ipcMain.handle('check-running-app', async (event, dir) => {
  try {
    const ps = `Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '${dir}*' } | Select-Object -ExpandProperty Id`
    const out = execFileSync('powershell', ['-NoProfile', '-Command', ps], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    const pids = out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    return { running: pids.length > 0, pids }
  } catch (e) {
    return { running: false, pids: [] }
  }
})

// 选择安装目录
ipcMain.handle('select-dir', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
    title: '选择安装目录',
  })
  if (result.canceled) return null
  return result.filePaths[0]
})

// 检查目录是否为空
ipcMain.handle('check-dir', async (event, dir) => {
  try {
    if (!fs.existsSync(dir)) return { exists: false, empty: true }
    const files = fs.readdirSync(dir)
    return { exists: true, empty: files.length === 0 }
  } catch (e) {
    return { exists: false, empty: true, error: e.message }
  }
})

// 获取应用源目录（安装器内置的 app 文件）
function getAppSource() {
  // 开发模式：项目根目录的 release/<version>/win-unpacked
  const candidates = [
    path.join(process.resourcesPath || __dirname, 'app'),
    path.join(__dirname, '..', '..', 'release', APP_VERSION, 'win-unpacked'),
  ]
  for (const p of candidates) {
    if (fs.existsSync(path.join(p, APP_NAME + '.exe'))) return p
  }
  return null
}

// 复制单个文件，遇到文件被占用时重试
function copyFileWithRetry(src, dst, retries = 5) {
  for (let i = 0; i < retries; i++) {
    try {
      fs.copyFileSync(src, dst)
      return
    } catch (e) {
      if ((e.code === 'EBUSY' || e.code === 'EPERM') && i < retries - 1) {
        const wait = 400 * (i + 1)
        const until = Date.now() + wait
        while (Date.now() < until) {} // 短暂等待
        continue
      }
      throw e
    }
  }
}

// 复制目录
function copyDir(src, dst, onProgress) {
  if (!fs.existsSync(dst)) fs.mkdirSync(dst, { recursive: true })
  const entries = fs.readdirSync(src, { withFileTypes: true })
  let done = 0
  for (const entry of entries) {
    const s = path.join(src, entry.name)
    const d = path.join(dst, entry.name)
    if (entry.isDirectory()) {
      copyDir(s, d, onProgress)
    } else {
      copyFileWithRetry(s, d)
      done++
      if (onProgress && done % 10 === 0) onProgress(done)
    }
  }
}

// 创建快捷方式（用 PowerShell）
function createShortcut(targetPath, linkPath, workingDir) {
  const ps = `
$WshShell = New-Object -comObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("${linkPath}")
$Shortcut.TargetPath = "${targetPath}"
$Shortcut.WorkingDirectory = "${workingDir}"
$Shortcut.IconLocation = "${targetPath},0"
$Shortcut.Description = "Andol - AI 桌面助手"
$Shortcut.Save()
`
  try {
    execFileSync('powershell', ['-NoProfile', '-Command', ps], { stdio: 'ignore' })
    return true
  } catch (e) {
    console.error('创建快捷方式失败:', e.message)
    return false
  }
}

// 写注册表卸载信息（用 reg.exe）
function writeRegistry(installDir) {
  const uninstaller = path.join(installDir, 'Uninstall Andol.exe')
  const commands = [
    `reg add "${REG_KEY}" /v DisplayName /t REG_SZ /d "Andol ${APP_VERSION}" /f`,
    `reg add "${REG_KEY}" /v DisplayVersion /t REG_SZ /d "${APP_VERSION}" /f`,
    `reg add "${REG_KEY}" /v InstallLocation /t REG_SZ /d "${installDir}" /f`,
    `reg add "${REG_KEY}" /v UninstallString /t REG_SZ /d "\\"${uninstaller}\\"" /f`,
    `reg add "${REG_KEY}" /v Publisher /t REG_SZ /d "Andol Team" /f`,
  ]
  try {
    for (const cmd of commands) execSync(cmd, { stdio: 'ignore' })
    return true
  } catch (e) {
    console.error('写注册表失败:', e.message)
    return false
  }
}

// 遍历注册表卸载项，找到真正的 Andol 应用记录
// 排除安装器/卸载器自身的 NSIS 记录（DisplayName 含"安装程序/卸载程序"）
function findInstalledAndol() {
  const roots = ['HKCU', 'HKLM']
  const views = ['64', '32']
  for (const view of views) {
    for (const root of roots) {
      try {
        // 用 reg query /s 递归列出该视图下所有卸载项
        const out = execFileSync(
          'reg',
          ['query', `${root}\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall`, '/s', `/reg:${view}`],
          { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true },
        )
        const lines = out.split(/\r?\n/)
        let currentKey = null
        let current = {}
        const flush = () => {
          if (
            current.DisplayName &&
            /^Andol(\s|$)/.test(current.DisplayName) &&
            !/安装程序|卸载程序|Installer|Uninstaller/i.test(current.DisplayName) &&
            (current.InstallLocation || current.UninstallString)
          ) {
            return { ...current, KeyPath: currentKey }
          }
          return null
        }
        for (const line of lines) {
          if (line.startsWith('HKEY_') || line.startsWith('HK')) {
            const found = flush()
            if (found) return found
            currentKey = line.trim().replace(/^HKEY_LOCAL_MACHINE/, 'HKLM').replace(/^HKEY_CURRENT_USER/, 'HKCU')
            current = {}
          } else {
            const m = line.match(/^\s*(\w+)\s+REG_SZ\s+(.+)$/)
            if (m) current[m[1]] = m[2].trim()
          }
        }
        const found = flush()
        if (found) return found
      } catch (e) {
        // 该视图/根键不存在，继续
      }
    }
  }
  return null
}

// 安装
ipcMain.handle('install', async (event, installDir, options = {}) => {
  const oldNoAsar = process.noAsar
  try {
    const source = getAppSource()
    if (!source) throw new Error('未找到应用文件，安装器可能不完整')

    // 临时禁用 asar 拦截：内置应用里有 resources/app.asar，
    // 不禁用会被 Electron 误解析为安装器自身归档导致 ENOENT
    process.noAsar = true

    // 复制文件
    fs.mkdirSync(installDir, { recursive: true })
    copyDir(source, installDir)

    process.noAsar = oldNoAsar

    // 创建快捷方式
    if (!fs.existsSync(START_MENU)) fs.mkdirSync(START_MENU, { recursive: true })
    const exePath = path.join(installDir, APP_NAME + '.exe')
    // 开始菜单快捷方式始终创建；桌面快捷方式按用户选择
    createShortcut(exePath, path.join(START_MENU, 'Andol.lnk'), installDir)
    if (options.createDesktopShortcut !== false) {
      createShortcut(exePath, path.join(process.env.USERPROFILE || 'C:\\', 'Desktop', 'Andol.lnk'), installDir)
    }

    // 写注册表
    writeRegistry(installDir)

    return { success: true, installDir }
  } catch (e) {
    process.noAsar = oldNoAsar
    return { success: false, error: e.message }
  }
})

// 读取卸载信息
ipcMain.handle('get-uninstall-info', async () => {
  const info = findInstalledAndol()
  if (info) return { installed: true, ...info }
  return { installed: false }
})

// 结束指定目录下正在运行的进程（卸载前必须，否则 exe 文件被锁定无法删除）
function killAppsInDir(dir) {
  try {
    const ps = `Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '${dir}*' } | Stop-Process -Force -ErrorAction SilentlyContinue`
    execFileSync('powershell', ['-NoProfile', '-Command', ps], {
      stdio: 'ignore', windowsHide: true,
    })
    return true
  } catch (e) {
    return false
  }
}

// 删除目录，带重试（等待文件句柄释放）
function removeDirWithRetry(dir, retries = 8) {
  const old = process.noAsar
  process.noAsar = true
  try {
    for (let i = 0; i < retries; i++) {
      try {
        fs.rmSync(dir, { recursive: true, force: true })
        if (!fs.existsSync(dir)) return { ok: true }
      } catch (e) {
        if (i === retries - 1) return { ok: false, error: e.message }
      }
      // 等待后重试
      const until = Date.now() + 500
      while (Date.now() < until) {}
    }
    return { ok: !fs.existsSync(dir), error: fs.existsSync(dir) ? '目录仍存在' : null }
  } finally {
    process.noAsar = old
  }
}

// 执行卸载
ipcMain.handle('uninstall', async (event, options = {}) => {
  const info = findInstalledAndol()
  const installDir = info?.InstallLocation || null
  const notes = []

  // 1. 结束正在运行的应用并删除安装目录
  // 注册表记录可能已被删掉但文件还在，此时扫描常见安装位置兜底
  const candidateDirs = [installDir]
  if (!installDir || !fs.existsSync(installDir)) {
    for (const d of [
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Andol'),
      'D:\\andol',
      'C:\\Program Files\\Andol',
    ]) {
      if (d && fs.existsSync(path.join(d, 'Andol.exe'))) candidateDirs.push(d)
    }
  }
  for (const dir of candidateDirs.filter(Boolean)) {
    if (!fs.existsSync(dir)) continue
    killAppsInDir(dir)
    const r = removeDirWithRetry(dir)
    if (!r.ok) {
      return {
        success: false,
        error: `无法删除安装目录（可能被占用）：${r.error}\n请关闭 Andol 后重试。`,
      }
    }
  }

  // 2. 删快捷方式
  for (const p of [
    path.join(START_MENU, 'Andol.lnk'),
    path.join(process.env.USERPROFILE || 'C:\\', 'Desktop', 'Andol.lnk'),
  ]) {
    try { if (fs.existsSync(p)) fs.unlinkSync(p) } catch (e) { notes.push('快捷方式未完全删除') }
  }

  // 3. 可选：删除本地配置和个人资料
  if (options.deleteData) {
    const dataDirs = [
      path.join(process.env.APPDATA || '', 'Andol'),
      path.join(process.env.LOCALAPPDATA || '', 'Andol'),
    ]
    for (const d of dataDirs) {
      if (d && fs.existsSync(d)) {
        const r = removeDirWithRetry(d)
        if (!r.ok) notes.push('个人数据未完全删除')
      }
    }
  }

  // 4. 最后才删注册表记录（保证失败时还能重试卸载）
  for (const key of [REG_KEY, info?.KeyPath].filter(Boolean)) {
    try { execFileSync('reg', ['delete', key, '/f'], { stdio: 'ignore' }) } catch (e) {}
  }

  return { success: true, notes }
})

// 窗口控制
ipcMain.handle('window-minimize', () => mainWindow?.minimize())
ipcMain.handle('window-close', () => mainWindow?.close())

// 打开目录
ipcMain.handle('open-dir', async (event, dir) => {
  shell.openPath(dir)
})
