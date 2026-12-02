import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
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
const result = spawnSync('npx', ['electron-builder', '--win', `-c.directories.output=${outDir}`], {
  stdio: 'inherit',
  shell: true,
  env,
})
if (result.status !== 0) {
  console.error(`[build] electron-builder 失败，退出码 ${result.status}`)
  process.exit(result.status ?? 1)
}

const exeName = `Andol-Windows-${version}-Setup.exe`
const srcExe = path.join(root, outDir, exeName)
const standardDir = path.join(root, 'release', version)
mkdirSync(standardDir, { recursive: true })
if (existsSync(srcExe)) {
  copyFileSync(srcExe, path.join(standardDir, exeName))
  const blockMap = `${srcExe}.blockmap`
  if (existsSync(blockMap)) copyFileSync(blockMap, path.join(standardDir, `${exeName}.blockmap`))
  console.log(`\n[build] 安装包: release/${version}/${exeName}`)
}

// 生成卸载说明文件（卸载 exe 由自定义卸载器构建步骤产出）
const uninstaller = spawnSync('python', ['scripts/make-uninstaller.py'], {
  cwd: root,
  stdio: 'inherit',
  shell: true,
})
if (uninstaller.status === 0) {
  console.log('[build] 卸载说明已生成到发布目录')
} else {
  console.warn('[build] 卸载说明生成失败（不影响安装包）')
}

// 构建自定义安装器与卸载器（现代 UI）
const instEnv = { ...env }
delete instEnv.ELECTRON_RUN_AS_NODE
delete instEnv.NODE_OPTIONS

if (existsSync(path.join(root, 'installer', 'scripts', 'build.js'))) {
  console.log('\n[build] 开始构建自定义安装器...')
  const instResult = spawnSync('node', ['installer/scripts/build.js'], {
    cwd: root,
    stdio: 'inherit',
    shell: true,
    env: instEnv,
  })
  if (instResult.status === 0) {
    console.log('[build] 自定义安装器已构建')
  } else {
    console.warn('[build] 自定义安装器构建失败（原 NSIS 安装包仍可用）')
  }
}

if (existsSync(path.join(root, 'installer', 'scripts', 'build-uninstaller.js'))) {
  console.log('\n[build] 开始构建自定义卸载器...')
  const unResult = spawnSync('node', ['installer/scripts/build-uninstaller.js'], {
    cwd: root,
    stdio: 'inherit',
    shell: true,
    env: instEnv,
  })
  if (unResult.status === 0) {
    console.log('[build] 自定义卸载器已构建')
  } else {
    console.warn('[build] 自定义卸载器构建失败（旧卸载器仍可用）')
  }
}
console.log(`[build] 本次构建目录: ${outDir}`)
