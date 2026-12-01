/**
 * window.api 类型声明
 * 渲染进程通过 window.api 访问主进程暴露的安全 API
 */

export interface ElectronAPI {
  /** 发送消息到主进程（无需回复） */
  send: (channel: string, ...args: unknown[]) => void
  /** 调用主进程 Handler（有返回值） */
  invoke: <T = unknown>(channel: string, ...args: unknown[]) => Promise<T>
  /** 监听主进程消息，返回取消监听函数 */
  on: (channel: string, listener: (...args: unknown[]) => void) => () => void
  /** 移除监听器 */
  removeListener: (channel: string, listener: (...args: unknown[]) => void) => void
  /** 一次性监听 */
  once: (channel: string, listener: (...args: unknown[]) => void) => void
}

declare global {
  interface Window {
    /** Electron 预加载脚本暴露的 API */
    api: ElectronAPI
    /** 是否运行在 Electron 环境 */
    isElectron?: boolean
  }
}

export {}
