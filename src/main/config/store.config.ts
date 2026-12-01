export interface StoreSchema {
  windowState: {
    width: number
    height: number
    x?: number
    y?: number
    isMaximized: boolean
  }
  theme: 'light' | 'dark' | 'system'
  locale: string
  autoLaunch: boolean
  alwaysOnTop: boolean
  modelConfig: {
    provider: string
    apiKey: string
    baseURL: string
    model: string
  }
  proxy: {
    enabled: boolean
    host: string
    port: number
  }
}

/**
 * electron-store 默认值
 */
export const storeDefaults: StoreSchema = {
  windowState: {
    width: 1200,
    height: 800,
    isMaximized: false,
  },
  theme: 'system',
  locale: 'zh-CN',
  autoLaunch: false,
  alwaysOnTop: false,
  modelConfig: {
    provider: 'openai',
    apiKey: '',
    baseURL: 'https://api.openai.com/v1',
    model: 'gpt-4o',
  },
  proxy: {
    enabled: false,
    host: '',
    port: 7890,
  },
}
