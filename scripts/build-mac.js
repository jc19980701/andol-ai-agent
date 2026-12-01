import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

if (process.platform !== 'darwin') {
  console.error(`
[build:mac] macOS 安装包只能在 macOS 系统上构建（苹果 hdiutil/签名工具链限制）。
当前系统: ${process.platform} —— 无法在此生成 DMG。

可选方案:
  1. 在 Mac 上执行: npm install && npm run build:mac
  2. 使用 GitHub Actions 云端 Mac 构建（已配置 .github/workflows/build-mac.yml）:
     - 将项目推送到 GitHub 仓库
     - Actions 页面 -> "Build macOS Installer" -> Run workflow
     - 构建完成后下载 Artifacts 中的 Andol-macOS
`)
  process.exit(1)
}

const root = process.cwd()
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
const version = pkg.version

const now = new Date()
const pad = (n) => String(n).padStart(2, '0')
const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
const outDir = `release/${version}-mac-${stamp}`

const archArg = process.argv.includes('--x64')
  ? ['--x64']
  : process.argv.includes('--arm64')
    ? ['--arm64']
    : []

console.log(`\n[build:mac] 输出目录: ${outDir}`)
const result = spawnSync(
  'npx',
  ['electron-builder', '--mac', ...archArg, `-c.directories.output=${outDir}`],
  {
    stdio: 'inherit',
    shell: true,
    env: {
      ...process.env,
      ELECTRON_BUILDER_BINARIES_MIRROR:
        'https://npmmirror.com/mirrors/electron-builder-binaries/',
      ELECTRON_MIRROR: 'https://npmmirror.com/mirrors/electron/',
    },
  },
)
if (result.status !== 0) {
  console.error(`[build:mac] electron-builder 失败，退出码 ${result.status}`)
  process.exit(result.status ?? 1)
}

const standardDir = path.join(root, 'release', version)
mkdirSync(standardDir, { recursive: true })
const artifacts = readdirSync(path.join(root, outDir)).filter(
  (f) => f.endsWith('.dmg') || f.endsWith('.zip'),
)
for (const file of artifacts) {
  copyFileSync(path.join(root, outDir, file), path.join(standardDir, file))
  console.log(`[build:mac] 产物: release/${version}/${file}`)
}
console.log(`[build:mac] 本次构建目录: ${outDir}`)
