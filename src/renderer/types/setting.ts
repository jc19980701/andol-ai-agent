/**
 * 设置相关类型
 */

export interface ModelConfig {
  provider: string
  apiKey: string
  baseURL: string
  model: string
  temperature?: number
  maxTokens?: number
}

export interface ProxyConfig {
  enabled: boolean
  host: string
  port: number
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system'
  /** 界面字体基准大小（px），14 为标准 */
  fontSize: number
  /** 更新清单地址；为空表示尚未配置 */
  updateUrl: string
  /** 桌面端启动后自动检查更新 */
  autoCheckUpdate: boolean
  locale: string
  autoLaunch: boolean
  alwaysOnTop: boolean
  modelConfig: ModelConfig
  proxy: ProxyConfig
}
