/**
 * 构建独立卸载器（现代 UI）
 * 临时切换安装器配置为卸载模式，打包后恢复
 */
const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

const installerDir = path.join(__dirname, '..')
const rootDir = path.join(installerDir, '..')
const pkgPath = path.join(installerDir, 'package.json')
const builderPath = path.join(installerDir, 'electron-builder.yml')
const mainPath = path.join(installerDir, 'src', 'main.js')
const nshPath = path.join(installerDir, 'build', 'installer.nsh')

const pkgOrig = fs.readFileSync(pkgPath, 'utf8')
const builderOrig = fs.readFileSync(builderPath, 'utf8')
const mainOrig = fs.readFileSync(mainPath, 'utf8')
const nshOrig = fs.readFileSync(nshPath, 'utf8')

function restore() {
  fs.writeFileSync(pkgPath, pkgOrig)
  fs.writeFileSync(builderPath, builderOrig)
  fs.writeFileSync(mainPath, mainOrig)
  fs.writeFileSync(nshPath, nshOrig)
}

try {
  // 1. 改 main.js 强制卸载模式
  let main = mainOrig.replace("'__ANDOL_MODE__' === 'uninstall'", "'uninstall' === 'uninstall'")
  fs.writeFileSync(mainPath, main)

  // 2. 改 package.json
  const pkg = JSON.parse(pkgOrig)
  pkg.name = 'andol-uninstaller'
  pkg.productName = 'Andol 卸载程序'
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2))

  // 3. 改 builder 配置（卸载器不含应用数据，体积小）
  const unBuilder = `
appId: com.andol.uninstaller
productName: Andol 卸载程序
copyright: Copyright © 2026 Andol Team
asar: true
directories:
  output: ../release/uninstaller
  buildResources: build
files:
  - src/**/*
  - package.json
win:
  target:
    - target: nsis
      arch:
        - x64
  icon: build/icons/icon.ico
  artifactName: Uninstall-Andol.exe
nsis:
  oneClick: true
  perMachine: false
  createDesktopShortcut: false
  createStartMenuShortcut: false
  deleteAppDataOnUninstall: true
  warningsAsErrors: false
  include: build/installer.nsh
`
  fs.writeFileSync(builderPath, unBuilder)

  // 3.5 覆盖 NSIS 文案为"正在加载卸载程序"
  const unNsh = nshOrig
    .replace('正在加载安装程序, 请稍候...', '正在加载卸载程序, 请稍候...')
    .replace('Loading installer, please wait...', 'Loading uninstaller, please wait...')
  fs.writeFileSync(nshPath, unNsh)

  // 4. 打包
  const env = { ...process.env }
  delete env.ELECTRON_RUN_AS_NODE
  delete env.NODE_OPTIONS
  const result = spawnSync(
    path.join(rootDir, 'node_modules', '.bin', 'electron-builder'),
    ['--win', '-c', 'electron-builder.yml'],
    { cwd: installerDir, stdio: 'inherit', env, shell: true },
  )
  if (result.status !== 0) {
    throw new Error(`打包失败，退出码 ${result.status}`)
  }

  // 5. 复制到发布目录
  const version = JSON.parse(pkgOrig).version
  const srcExe = path.join(rootDir, 'release', 'uninstaller', 'Uninstall-Andol.exe')
  const standardDir = path.join(rootDir, 'release', version)
  if (fs.existsSync(srcExe)) {
    fs.copyFileSync(srcExe, path.join(standardDir, 'Uninstall-Andol.exe'))
    console.log(`[uninstaller] 卸载器: release/${version}/Uninstall-Andol.exe`)
  }
} finally {
  restore()
  console.log('[uninstaller] 配置已恢复')
}
