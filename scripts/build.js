import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
const version = pkg.version

const now = new Date()
const pad = (n) => String(n).padStart(2, '0')
const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
const outDir = `release/${version}-${stamp}`

const env = {
  ...process.env,
  ELECTRON_BUILDER_BINARIES_MIRROR: 'https://npmmirror.com/mirrors/electron-builder-binaries/',
  ELECTRON_MIRROR: 'https://npmmirror.com/mirrors/electron/',
}

console.log(`\n[build] 输出目录: ${outDir}`)

// 只打包应用目录（win-unpacked），供自定义安装器使用；不再生成旧 NSIS 安装包
const result = spawnSync(
  'npx',
  ['electron-builder', '--win', '--dir', `-c.directories.output=${outDir}`],
  { stdio: 'inherit', shell: true, env },
)
if (result.status !== 0) {
  console.error(`[build] electron-builder 失败，退出码 ${result.status}`)
  process.exit(result.status ?? 1)
}

const standardDir = path.join(root, 'release', version)
mkdirSync(standardDir, { recursive: true })

const instEnv = { ...env }
delete instEnv.ELECTRON_RUN_AS_NODE
delete instEnv.NODE_OPTIONS

// 构建自定义安装器（现代 UI，内含应用文件）
if (existsSync(path.join(root, 'installer', 'scripts', 'build.js'))) {
  console.log('\n[build] 开始构建自定义安装器...')
  const instResult = spawnSync('node', ['installer/scripts/build.js'], {
    cwd: root, stdio: 'inherit', shell: true, env: instEnv,
  })
  if (instResult.status === 0) {
    console.log('[build] 自定义安装器已构建')
  } else {
    console.error('[build] 自定义安装器构建失败')
    process.exit(1)
  }
}

// 构建自定义卸载器（现代 UI）
if (existsSync(path.join(root, 'installer', 'scripts', 'build-uninstaller.js'))) {
  console.log('\n[build] 开始构建自定义卸载器...')
  const unResult = spawnSync('node', ['installer/scripts/build-uninstaller.js'], {
    cwd: root, stdio: 'inherit', shell: true, env: instEnv,
  })
  if (unResult.status === 0) {
    console.log('[build] 自定义卸载器已构建')
  } else {
    console.error('[build] 自定义卸载器构建失败')
    process.exit(1)
  }
}

console.log(`\n[build] 完成。发布目录: release/${version}/`)
console.log(`[build] 本次构建目录: ${outDir}`)
