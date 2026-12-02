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
      fs.copyFileSync(s, d)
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

// 安装
ipcMain.handle('install', async (event, installDir) => {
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
    createShortcut(exePath, path.join(START_MENU, 'Andol.lnk'), installDir)
    createShortcut(exePath, path.join(process.env.USERPROFILE || 'C:\\', 'Desktop', 'Andol.lnk'), installDir)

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
  try {
    const out = execFileSync('reg', ['query', REG_KEY], { encoding: 'utf8' })
    const info = {}
    for (const line of out.split('\n')) {
      const m = line.match(/^\s*(\w+)\s+REG_SZ\s+(.+)$/)
      if (m) info[m[1]] = m[2].trim()
    }
    return { installed: true, ...info }
  } catch (e) {
    return { installed: false }
  }
})

// 执行卸载
ipcMain.handle('uninstall', async () => {
  try {
    const out = execFileSync('reg', ['query', REG_KEY, '/v', 'InstallLocation'], { encoding: 'utf8' })
    const m = out.match(/InstallLocation\s+REG_SZ\s+(.+)/)
    const installDir = m ? m[1].trim() : null

    if (installDir && fs.existsSync(installDir)) {
      fs.rmSync(installDir, { recursive: true, force: true })
    }
    // 删快捷方式
    for (const p of [
      path.join(START_MENU, 'Andol.lnk'),
      path.join(process.env.USERPROFILE || 'C:\\', 'Desktop', 'Andol.lnk'),
    ]) {
      if (fs.existsSync(p)) fs.unlinkSync(p)
    }
    // 删注册表
    try { execFileSync('reg', ['delete', REG_KEY, '/f'], { stdio: 'ignore' }) } catch (e) {}

    return { success: true }
  } catch (e) {
    return { success: false, error: e.message }
  }
})

// 窗口控制
ipcMain.handle('window-minimize', () => mainWindow?.minimize())
ipcMain.handle('window-close', () => mainWindow?.close())

// 打开目录
ipcMain.handle('open-dir', async (event, dir) => {
  shell.openPath(dir)
})
