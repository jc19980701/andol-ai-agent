import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { AppSettings, ModelConfig, ProxyConfig } from '../types'
import { DEFAULT_FONT_SIZE, type ThemeMode } from '../constants/theme'
import { useStorage } from '../utils/storage'

const storage = useStorage<AppSettings>('app-settings')

const defaultSettings: AppSettings = {
  theme: 'system',
  fontSize: DEFAULT_FONT_SIZE,
  updateUrl: import.meta.env.VITE_ANDOL_UPDATE_URL || '',
  autoCheckUpdate: true,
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

function systemPrefersDark() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches
}

export const useSettingStore = defineStore('setting', () => {
  const settings = ref<AppSettings>({ ...defaultSettings, ...storage.get() })

  // 监听变化自动持久化
  watch(
    settings,
    (val) => {
      storage.set(val)
    },
    { deep: true },
  )

  function setTheme(theme: ThemeMode) {
    settings.value.theme = theme
    applyTheme(theme)
  }

  function applyTheme(theme: ThemeMode) {
    let actualTheme = theme
    if (theme === 'system') {
      actualTheme = systemPrefersDark() ? 'dark' : 'light'
    }
    document.documentElement.setAttribute('data-theme', actualTheme)
  }

  function setFontSize(size: number) {
    settings.value.fontSize = size
    applyFontSize(size)
  }

  function applyFontSize(size: number) {
    const safeSize = Number.isFinite(size) && size > 0 ? size : DEFAULT_FONT_SIZE
    document.documentElement.style.setProperty('--font-scale', String(safeSize / DEFAULT_FONT_SIZE))
  }

  function updateModelConfig(config: Partial<ModelConfig>) {
    settings.value.modelConfig = { ...settings.value.modelConfig, ...config }
  }

  function updateProxy(config: Partial<ProxyConfig>) {
    settings.value.proxy = { ...settings.value.proxy, ...config }
  }

  function reset() {
    settings.value = { ...defaultSettings }
    applyTheme(settings.value.theme)
    applyFontSize(settings.value.fontSize)
    storage.clear()
  }

  // 初始化主题与字号
  applyTheme(settings.value.theme)
  applyFontSize(settings.value.fontSize)

  // 跟随系统主题时，系统切换后同步刷新
  if (typeof window !== 'undefined' && window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
      if (settings.value.theme === 'system') applyTheme('system')
    })
  }

  return {
    settings,
    setTheme,
    applyTheme,
    setFontSize,
    applyFontSize,
    updateModelConfig,
    updateProxy,
    reset,
  }
})
