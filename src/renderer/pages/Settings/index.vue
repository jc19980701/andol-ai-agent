<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSettingStore } from '../../stores'
import { fontSizeOptions, themeOptions } from '../../constants/theme'
import { useToast } from '../../composables/useToast'
import { useUpdater } from '../../composables/useUpdater'

const settingStore = useSettingStore()
const toast = useToast()
const updater = useUpdater()
const activeTab = ref('外观')
const tabs = ['通用', '外观', '模型', '快捷键', '关于']

const updateStatusText = computed(() => {
  const { status, latestVersion, error } = updater.state.value
  if (error) return `更新失败：${error}`
  switch (status) {
    case 'checking':
      return '正在检查更新…'
    case 'available':
      return `发现新版本 ${latestVersion}`
    case 'up-to-date':
      return '当前已是最新版本'
    case 'downloading':
      return `正在下载更新 ${updater.state.value.progress}%`
    case 'downloaded':
      return '更新包已下载完成'
    case 'installing':
      return '正在安装更新…'
    default:
      return '尚未检查更新'
  }
})

function saveSettings() {
  toast.show('设置已保存')
}

function resetSettings() {
  settingStore.reset()
  toast.show('已恢复默认设置')
}

function toggleTop() {
  window.api?.send('window:toggle-top')
  toast.show('窗口置顶状态已切换')
}
</script>

<template>
  <div class="settings-page">
    <header class="page-header">
      <h1>设置</h1>
    </header>

    <div class="settings-layout">
      <nav class="settings-nav">
        <button
          v-for="tab in tabs"
          :key="tab"
          :class="{ active: activeTab === tab }"
          @click="activeTab = tab"
        >
          {{ tab }}
        </button>
      </nav>

      <div class="settings-content">
        <template v-if="activeTab === '通用'">
          <section class="card">
            <h2>启动与窗口</h2>
            <div class="setting-row">
              <div><div class="label">开机自启动</div><div class="hint">登录系统后自动运行 Andol</div></div>
              <input type="checkbox" :checked="settingStore.settings.autoLaunch" @change="(e) => (settingStore.settings.autoLaunch = (e.target as HTMLInputElement).checked)" />
            </div>
            <div class="setting-row">
              <div><div class="label">窗口置顶</div><div class="hint">始终显示在其他窗口之上</div></div>
              <input type="checkbox" :checked="settingStore.settings.alwaysOnTop" @change="(e) => { settingStore.settings.alwaysOnTop = (e.target as HTMLInputElement).checked; toggleTop() }" />
            </div>
          </section>
        </template>

        <template v-else-if="activeTab === '外观'">
          <section class="card">
            <h2>主题</h2>
            <div class="setting-row">
              <div><div class="label">界面主题</div><div class="hint">选择浅色或深色外观</div></div>
              <select :value="settingStore.settings.theme" @change="(e) => settingStore.setTheme((e.target as HTMLSelectElement).value as any)">
                <option v-for="opt in themeOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
              </select>
            </div>
            <div class="setting-row">
              <div><div class="label">字体大小</div><div class="hint">调整界面文字的显示大小</div></div>
              <select :value="settingStore.settings.fontSize" @change="(e) => settingStore.setFontSize(Number((e.target as HTMLSelectElement).value))">
                <option v-for="opt in fontSizeOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
              </select>
            </div>
          </section>
        </template>

        <template v-else-if="activeTab === '模型'">
          <section class="card">
            <h2>模型服务</h2>
            <div class="setting-row column">
              <div class="label">Provider</div>
              <input type="text" :value="settingStore.settings.modelConfig.provider" @input="(e) => settingStore.updateModelConfig({ provider: (e.target as HTMLInputElement).value })" />
            </div>
            <div class="setting-row column">
              <div class="label">API Key</div>
              <input type="password" :value="settingStore.settings.modelConfig.apiKey" @input="(e) => settingStore.updateModelConfig({ apiKey: (e.target as HTMLInputElement).value })" placeholder="sk-..." />
            </div>
            <div class="setting-row column">
              <div class="label">Base URL</div>
              <input type="text" :value="settingStore.settings.modelConfig.baseURL" @input="(e) => settingStore.updateModelConfig({ baseURL: (e.target as HTMLInputElement).value })" />
            </div>
            <div class="setting-row column">
              <div class="label">Model</div>
              <input type="text" :value="settingStore.settings.modelConfig.model" @input="(e) => settingStore.updateModelConfig({ model: (e.target as HTMLInputElement).value })" />
            </div>
          </section>
        </template>

        <template v-else-if="activeTab === '快捷键'">
          <section class="card">
            <h2>快捷键</h2>
            <div class="setting-row"><div class="label">唤起窗口</div><span class="key">Alt + Space</span></div>
            <div class="setting-row"><div class="label">发送消息</div><span class="key">Enter</span></div>
            <div class="setting-row"><div class="label">换行</div><span class="key">Shift + Enter</span></div>
          </section>
        </template>

        <template v-else>
          <section class="card">
            <h2>关于</h2>
            <div class="about">
              <div class="about-logo">A</div>
              <div>
                <div class="about-name">Andol</div>
                <div class="hint">安豆智能体 · 版本 {{ updater.state.value.currentVersion }}</div>
              </div>
            </div>
          </section>

          <section class="card update-card">
            <h2>版本更新</h2>
            <div class="setting-row column">
              <div class="label">更新源地址</div>
              <input
                v-model="settingStore.settings.updateUrl"
                type="text"
                placeholder="https://example.com/andol/latest.json"
              />
              <div class="hint">指向一个 JSON 更新清单，留空则无法检查更新</div>
            </div>
            <div class="setting-row">
              <div><div class="label">启动时自动检查</div><div class="hint">桌面端启动后检查是否有新版本</div></div>
              <input v-model="settingStore.settings.autoCheckUpdate" type="checkbox" />
            </div>
            <div class="update-status">
              <div class="status-line">
                <span class="label">当前状态</span>
                <span :class="['status-text', updater.state.value.status]">{{ updateStatusText }}</span>
              </div>
              <div v-if="updater.state.value.notes" class="update-notes">{{ updater.state.value.notes }}</div>
              <div v-if="updater.state.value.status === 'downloading'" class="progress-track">
                <div class="progress-fill" :style="{ width: updater.state.value.progress + '%' }" />
              </div>
              <div class="update-actions">
                <button class="plain-btn" :disabled="updater.busy.value" @click="updater.check">检查更新</button>
                <button
                  v-if="updater.state.value.status === 'available'"
                  class="plain-btn"
                  :disabled="updater.busy.value"
                  @click="updater.download"
                >
                  下载更新
                </button>
                <button
                  v-if="updater.state.value.status === 'downloaded'"
                  class="save-btn"
                  :disabled="updater.busy.value"
                  @click="updater.install"
                >
                  安装并重启
                </button>
              </div>
            </div>
          </section>
        </template>

        <div class="settings-footer">
          <button class="reset" @click="resetSettings">恢复默认</button>
          <button class="save" @click="saveSettings">保存设置</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.settings-page {
  height: 100%;
  overflow-y: auto;
  padding: 8px 40px 40px;
}
.page-header {
  margin-bottom: 20px;
  h1 {
    font-size: calc(19px * var(--font-scale, 1));
    font-weight: 600;
  }
}
.settings-layout {
  display: flex;
  gap: 28px;
  align-items: flex-start;
}
.settings-nav {
  flex: 0 0 130px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  button {
    padding: 8px 10px;
    border-radius: 6px;
    font-size: calc(12px * var(--font-scale, 1));
    text-align: left;
    color: #666;
    &:hover {
      background: #f6f6f7;
    }
    &.active {
      background: #f0f0f2;
      color: #1f1f1f;
      font-weight: 500;
    }
  }
}
.settings-content {
  flex: 1;
  min-width: 0;
  max-width: 620px;
}
.card {
  border: 1px solid #ececee;
  border-radius: 10px;
  padding: 8px 18px 18px;
  h2 {
    font-size: calc(13px * var(--font-scale, 1));
    font-weight: 600;
    padding: 12px 0;
    border-bottom: 1px solid #f2f2f3;
    margin-bottom: 4px;
  }
}
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 14px 0;
  border-bottom: 1px solid #f5f5f6;
  &:last-child {
    border-bottom: none;
  }
  &.column {
    display: block;
    input {
      display: block;
      width: 100%;
      margin-top: 8px;
    }
  }
  .label {
    font-size: calc(12.5px * var(--font-scale, 1));
  }
  .hint {
    font-size: calc(11px * var(--font-scale, 1));
    color: #9a9a9e;
    margin-top: 3px;
  }
  input[type='text'],
  input[type='password'],
  select {
    width: 280px;
    padding: 7px 10px;
    border: 1px solid #e6e6e8;
    border-radius: 6px;
    outline: none;
    font-size: calc(12px * var(--font-scale, 1));
    &:focus {
      border-color: #bfbfc4;
    }
  }
  input[type='checkbox'] {
    width: 16px;
    height: 16px;
    accent-color: #1d1d1f;
  }
}
.key {
  padding: 4px 8px;
  border: 1px solid #e6e6e8;
  border-radius: 5px;
  font-size: calc(11px * var(--font-scale, 1));
  color: #666;
}
.about {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px 0 8px;
  .about-logo {
    width: 44px;
    height: 44px;
    border-radius: 11px;
    background: #1d1d1f;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: calc(20px * var(--font-scale, 1));
    font-weight: 600;
  }
  .about-name {
    font-size: calc(14px * var(--font-scale, 1));
    font-weight: 600;
    margin-bottom: 3px;
  }
}

.update-card {
  margin-top: 16px;
}

.update-status {
  padding: 12px 0 4px;

  .status-line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-size: calc(12px * var(--font-scale, 1));
  }

  .status-text {
    color: #5b5b5f;
    &.available,
    &.downloaded {
      color: #16a98a;
    }
    &.error {
      color: #e54545;
    }
  }

  .update-notes {
    margin-top: 10px;
    padding: 10px 12px;
    border-radius: 7px;
    background: #f7f7f8;
    color: #6b6b70;
    font-size: calc(11.5px * var(--font-scale, 1));
    line-height: 1.6;
    white-space: pre-line;
  }

  .progress-track {
    height: 6px;
    margin-top: 12px;
    border-radius: 3px;
    background: #ececee;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    border-radius: 3px;
    background: #2f6df6;
    transition: width 0.18s ease;
  }

  .update-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 14px;
  }
}

.plain-btn,
.save-btn {
  padding: 7px 14px;
  border: 1px solid #e4e4e6;
  border-radius: 7px;
  background: #fff;
  color: #2f2f31;
  font-size: calc(12px * var(--font-scale, 1));

  &:hover {
    background: #f6f6f7;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.save-btn {
  background: #1d1d1f;
  border-color: #1d1d1f;
  color: #fff;

  &:hover {
    background: #333;
  }
}

.settings-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 24px;

  button {
    padding: 8px 16px;
    border: 1px solid #e4e4e6;
    border-radius: 7px;
    font-size: calc(12px * var(--font-scale, 1));

    &.save {
      background: #1d1d1f;
      border-color: #1d1d1f;
      color: #fff;
    }
    &:hover {
      filter: brightness(0.96);
    }
  }
}
</style>
