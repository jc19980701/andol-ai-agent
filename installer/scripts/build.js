/**
 * 构建 Andol 安装器
 * 1. 找到最新的 win-unpacked 应用目录，复制到 installer/app
 * 2. 用 electron-builder 打包安装器为单文件 exe
 */
const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

const installerDir = path.join(__dirname, '..')
const rootDir = path.join(installerDir, '..')
const releaseDir = path.join(rootDir, 'release')

// 找最新的 win-unpacked
function findLatestApp() {
  const candidates = []
  for (const entry of fs.readdirSync(releaseDir)) {
    const p = path.join(releaseDir, entry, 'win-unpacked')
    if (fs.existsSync(path.join(p, 'Andol.exe'))) {
      candidates.push({ path: p, mtime: fs.statSync(p).mtimeMs })
    }
  }
  candidates.sort((a, b) => b.mtime - a.mtime)
  return candidates[0]?.path
}

const appSource = findLatestApp()
if (!appSource) {
  console.error('[installer] 未找到应用文件（win-unpacked），请先运行 npm run build')
  process.exit(1)
}
console.log(`[installer] 应用源: ${appSource}`)

// 复制到 installer/app
const appDest = path.join(installerDir, 'app')
if (fs.existsSync(appDest)) fs.rmSync(appDest, { recursive: true, force: true })
fs.cpSync(appSource, appDest, { recursive: true })
console.log('[installer] 应用文件已复制')

// 打包安装器
const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
delete env.NODE_OPTIONS
env.ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
env.ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'

const result = spawnSync(
  path.join(rootDir, 'node_modules', '.bin', 'electron-builder'),
  ['--win', '-c', 'electron-builder.yml'],
  { cwd: installerDir, stdio: 'inherit', env, shell: true },
)
if (result.status !== 0) {
  console.error(`[installer] 打包失败，退出码 ${result.status}`)
  process.exit(result.status ?? 1)
}

// 复制到标准发布目录
const version = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'))).version
const outExe = path.join(releaseDir, 'installer', 'Andol-Setup-' + version + '.exe')
const standardDir = path.join(releaseDir, version)
if (fs.existsSync(outExe)) {
  fs.mkdirSync(standardDir, { recursive: true })
  fs.copyFileSync(outExe, path.join(standardDir, `Andol-Installer-${version}.exe`))
  console.log(`[installer] 安装器: release/${version}/Andol-Installer-${version}.exe`)
}
