import { watch } from 'vue'
import { useSettingStore } from '../stores/settingStore'

/**
 * 主题切换 Composable
 */
export function useTheme() {
  const settingStore = useSettingStore()

  const applyTheme = () => settingStore.applyTheme(settingStore.settings.theme)

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaQuery.addEventListener('change', () => {
    if (settingStore.settings.theme === 'system') {
      applyTheme()
    }
  })

  watch(
    () => settingStore.settings.theme,
    () => applyTheme(),
  )

  return {
    theme: () => settingStore.settings.theme,
    setTheme: settingStore.setTheme,
    applyTheme,
  }
}
