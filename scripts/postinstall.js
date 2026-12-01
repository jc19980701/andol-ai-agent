/**
 * postinstall 脚本
 * 安装依赖后自动执行
 * 可用于 electron 二进制下载镜像配置、native 模块重建等
 */
import { execSync } from 'node:child_process'

console.log('🚀 Andol postinstall...')

// 创建必要的目录
import { mkdirSync, existsSync } from 'node:fs'

const dirs = ['dist-electron', 'dist', 'dist-web', 'release']
dirs.forEach((dir) => {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
    console.log(`  ✅ 创建目录: ${dir}`)
  }
})

console.log('✨ postinstall 完成')
