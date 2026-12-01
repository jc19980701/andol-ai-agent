import { ref } from 'vue'

/**
 * 判断当前运行环境 Web / Electron
 */
export function useIsElectron() {
  const isElectron = ref(!!(window as any).api && !!(window as any).electronAPI)
  const isWeb = ref(!isElectron.value)

  // 简单检测：存在 window.api 且 navigator.userAgent 包含 Electron
  const detect = () => {
    const ua = navigator.userAgent.toLowerCase()
    isElectron.value = (window as any).api !== undefined || ua.includes('electron')
    isWeb.value = !isElectron.value
  }

  detect()

  return { isElectron, isWeb, detect }
}
