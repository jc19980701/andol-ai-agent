import { defineConfig } from 'vite'
import path from 'node:path'
import vue from '@vitejs/plugin-vue'
import electron from 'vite-plugin-electron/simple'

/**
 * electron-vite 公共基础配置
 * 用于 Electron 应用的开发与构建
 *
 * 环境变量：
 *   ELECTRON=false  pnpm dev    → 纯 Web 模式（不拉起 Electron，仅浏览器预览）
 *   ELECTRON=true   pnpm dev    → Electron 完整模式（默认）
 */
const enableElectron = process.env.ELECTRON !== 'false'

export default defineConfig({
  plugins: [
    vue(),
    enableElectron
      ? electron({
          main: {
            entry: 'src/main/index.ts',
            // Electron 子进程异常退出时不影响 Vite 主进程
            onstart({ startup }) {
              startup()
            },
          },
          preload: {
            input: path.join(__dirname, 'src/preload/index.ts'),
          },
          renderer: process.env.NODE_ENV === 'test' ? undefined : {},
        })
      : null,
  ].filter(Boolean),
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src/renderer'),
    },
  },
  server: {
    port: 5173,
    strictPort: false, // 端口被占用时自动切换
    host: '127.0.0.1',
  },
  build: {
    outDir: 'dist',
  },
})
