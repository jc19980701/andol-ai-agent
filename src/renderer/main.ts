import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { useSettingStore } from './stores/settingStore'
// import { registerGlobalComponents } from './components'

import './assets/css/reset.css'
import './assets/css/global.scss'

const app = createApp(App)

app.use(createPinia())

// 初始化设置（主题 / 字号在应用启动时即生效）
useSettingStore()

app.use(router)

// 全局组件自动注册
// registerGlobalComponents(app)

app.mount('#app')

// Electron 环境下监听主进程消息
if (window.api) {
  window.api.on('main-process-message', (_event, message) => {
    console.log('[Main]', message)
  })
}
