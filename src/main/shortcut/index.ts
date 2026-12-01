import { app } from 'electron'
import { logger } from '../utils/logger'


export interface ShortcutDefinition {
  /** 加速键，如 "CommandOrControl+Shift+A" */
  accelerator: string
  /** 描述 */
  description: string
  /** 默认启用 */
  enabled: boolean
}

/**
 * 应用预设的全局快捷键
 */
export const defaultShortcuts: ShortcutDefinition[] = [
  {
    accelerator: 'CommandOrControl+Shift+W',
    description: '显示/隐藏主窗口',
    enabled: true,
  },
  {
    accelerator: 'CommandOrControl+Shift+A',
    description: '新建对话',
    enabled: true,
  },
]

/**
 * 设置开机自启动
 */
export function setAutoLaunch(enable: boolean) {
  try {
    app.setLoginItemSettings({
      openAtLogin: enable,
      openAsHidden: false,
    })
    logger.info(`开机自启动: ${enable ? '开启' : '关闭'}`)
    return true
  } catch (error) {
    logger.error('设置开机自启动失败', error)
    return false
  }
}

/**
 * 获取开机自启动状态
 */
export function isAutoLaunchEnabled(): boolean {
  return app.getLoginItemSettings().openAtLogin
}
