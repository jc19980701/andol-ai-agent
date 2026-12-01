import { ipcRenderer, contextBridge } from 'electron'
import type { IpcChannels } from '../main/ipc/channels'

/**
 * 预加载脚本【隔离层】
 * 仅通过 contextBridge 暴露有限、安全的 API 给渲染进程
 * 禁止在此处写任何业务逻辑
 */

// 类型安全的 invoke 封装
type InvokeHandler = <T = unknown>(channel: string, ...args: unknown[]) => Promise<T>
type OnHandler = (channel: string, listener: (...args: unknown[]) => void) => () => void
type SendHandler = (channel: string, ...args: unknown[]) => void

const api = {
  /** 发送消息到主进程（无需回复） */
  send: ((channel: string, ...args: unknown[]) => {
    ipcRenderer.send(channel, ...args)
  }) as SendHandler,

  /** 调用主进程 Handler（有返回值） */
  invoke: (<T = unknown>(channel: string, ...args: unknown[]) => {
    return ipcRenderer.invoke(channel, ...args) as Promise<T>
  }) as InvokeHandler,

  /** 监听主进程消息（返回取消监听函数） */
  on: ((channel: string, listener: (...args: unknown[]) => void) => {
    const wrapped = (_event: Electron.IpcRendererEvent, ...args: unknown[]) => listener(...args)
    ipcRenderer.on(channel, wrapped)
    // 返回取消函数，方便组件卸载时清理
    return () => {
      ipcRenderer.removeListener(channel, wrapped)
    }
  }) as OnHandler,

  /** 移除监听器 */
  removeListener: ((channel: string, listener: (...args: unknown[]) => void) => {
    ipcRenderer.removeListener(channel, listener)
  }) as (channel: string, listener: (...args: unknown[]) => void) => void,

  /** 一次性监听 */
  once: ((channel: string, listener: (...args: unknown[]) => void) => {
    ipcRenderer.once(channel, (_event, ...args) => listener(...args))
  }) as (channel: string, listener: (...args: unknown[]) => void) => void,
}

contextBridge.exposeInMainWorld('api', api)
