import { ref } from 'vue'
import {
  checkUpdate,
  configureUpdate,
  downloadUpdate,
  getUpdateState,
  installUpdate,
  isDesktop,
  subscribeProgress,
  subscribeUpdate,
  type UpdateState,
} from '../api/update'
import { useSettingStore } from '../stores/settingStore'
import { useToast } from './useToast'

const state = ref<UpdateState>({
  status: 'idle',
  currentVersion: '2.1.3',
  latestVersion: '',
  notes: '',
  publishedAt: '',
  force: false,
  progress: 0,
  filePath: '',
  error: '',
  sourceUrl: '',
})
const busy = ref(false)
let initialized = false

function ensureInitialized() {
  if (initialized) return
  initialized = true
  subscribeUpdate((next) => {
    state.value = next
  })
  subscribeProgress(({ progress }) => {
    state.value = { ...state.value, progress }
  })
  const store = useSettingStore()
  configureUpdate({
    url: store.settings.updateUrl,
    autoCheck: store.settings.autoCheckUpdate,
  })
  getUpdateState().then((result) => {
    if (result.success && result.data) state.value = result.data
  })

  // 桌面端且配置了更新源时，启动后延迟自动检查一次
  if (isDesktop() && store.settings.autoCheckUpdate && store.settings.updateUrl.trim()) {
    setTimeout(() => {
      checkUpdate(store.settings.updateUrl.trim())
    }, 2000)
  }
}

export function useUpdater() {
  const toast = useToast()
  ensureInitialized()

  async function check() {
    const store = useSettingStore()
    const url = store.settings.updateUrl.trim()
    busy.value = true
    try {
      configureUpdate({ url, autoCheck: store.settings.autoCheckUpdate })
      const result = await checkUpdate(url)
      if (!result.success) toast.show(result.message || '检查更新失败')
      else if (state.value.status === 'up-to-date') toast.show('当前已是最新版本')
      else if (state.value.status === 'available') toast.show(`发现新版本 ${state.value.latestVersion}`)
    } finally {
      busy.value = false
    }
  }

  async function download() {
    busy.value = true
    try {
      const result = await downloadUpdate(state.value.sourceUrl)
      if (!result.success) toast.show(result.message || '下载失败')
      else toast.show('更新包下载完成')
    } finally {
      busy.value = false
    }
  }

  async function install() {
    busy.value = true
    try {
      const result = await installUpdate(state.value.filePath)
      toast.show(result.success ? '正在安装更新' : result.message || '安装失败')
    } finally {
      busy.value = false
    }
  }

  return { state, busy, check, download, install }
}
