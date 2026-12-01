import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 路径工具
 *
 * 重要说明：vite-plugin-electron 会把主进程打包为 dist-electron/index.js
 * 打包后 import.meta.url 指向 dist-electron/index.js，而非源文件
 * 因此 dirname 即为 dist-electron 目录本身
 */

// 打包后 = dist-electron/，开发态 vite-plugin-electron 运行时也是这个目录
const _BUNDLE_DIR = path.dirname(fileURLToPath(import.meta.url))

/** 应用根目录（项目根） */
export const APP_ROOT = path.resolve(_BUNDLE_DIR, '..')

/** 主进程构建产物目录 */
export const MAIN_DIST = _BUNDLE_DIR

/** 渲染进程构建产物目录 */
export const RENDERER_DIST = path.join(APP_ROOT, 'dist')

/** 公共资源目录 */
export const PUBLIC_DIR = path.join(APP_ROOT, 'public')
