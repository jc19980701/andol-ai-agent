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

// 生成卸载助手 exe（NSIS 编译）与说明文件
const uninstallExe = path.join(standardDir, 'Uninstall-Andol.exe')
const makensis = path.join(
  process.env.LOCALAPPDATA || '',
  'electron-builder/Cache/nsis/nsis-3.0.4.1/Bin/makensis.exe',
)
if (existsSync(makensis)) {
  const compiled = spawnSync(
    makensis,
    ['/INPUTCHARSET', 'UTF8', `/DUNINST_OUT=${uninstallExe}`, 'build/uninstaller.nsi'],
    { cwd: root, stdio: 'inherit', shell: true },
  )
  if (compiled.status === 0 && existsSync(uninstallExe)) {
    console.log(`[build] 卸载程序: release/${version}/Uninstall-Andol.exe`)
  } else {
    console.warn('[build] 卸载 exe 编译失败（可手动运行 makensis 编译）')
  }
} else {
  console.warn('[build] 未找到 NSIS 编译器，跳过卸载 exe 生成')
}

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
console.log(`[build] 本次构建目录: ${outDir}`)
