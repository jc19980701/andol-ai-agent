import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios'
import { useSettingStore } from '../stores/settingStore'

/**
 * Axios 基础封装与拦截器
 */

const request: AxiosInstance = axios.create({
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

request.interceptors.request.use(
  (config) => {
    const settingStore = useSettingStore()
    const { modelConfig, proxy } = settingStore.settings

    if (config.baseURL === undefined && modelConfig.baseURL) {
      config.baseURL = modelConfig.baseURL
    }

    if (modelConfig.apiKey) {
      config.headers.Authorization = `Bearer ${modelConfig.apiKey}`
    }

    // 设置代理（Electron 环境需要主进程处理代理）
    if (proxy.enabled && proxy.host) {
      // 浏览器环境代理需要自行配置
      // Electron 环境在主进程 session 中设置
    }

    return config
  },
  (error) => Promise.reject(error),
)

request.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error?.response?.data?.error?.message || error?.message || '请求失败'
    console.error('[API Error]', message)
    return Promise.reject(error)
  },
)

export function http<T = unknown>(config: AxiosRequestConfig): Promise<T> {
  return request.request(config) as Promise<T>
}

export default request
