<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSettingStore } from '../stores'
import { fontSizeOptions, themeOptions } from '../constants/theme'
import { useToast } from '../composables/useToast'
import { useUpdater } from '../composables/useUpdater'

defineProps<{
  userName: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'logout'): void
}>()

const settingStore = useSettingStore()
const toast = useToast()
const updater = useUpdater()

type Panel = 'root' | 'settings' | 'appearance' | 'update' | 'logout'

const panel = ref<Panel>('root')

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

function toggleTop() {
  window.api?.send('window:toggle-top')
  toast.show('窗口置顶状态已切换')
}

function confirmLogout() {
  emit('logout')
}
</script>

<template>
  <div class="profile-panel">
    <div class="profile-head">
      <div class="profile-avatar">{{ userName.slice(0, 1) }}</div>
      <div class="profile-meta">
        <div class="profile-name">{{ userName }}</div>
        <div class="profile-account">已登录 · Andol 账号</div>
      </div>
    </div>

    <div v-if="panel === 'root'" class="profile-menu">
      <button class="profile-item" @click="panel = 'settings'">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
        <span class="profile-item-label">设置</span>
        <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      <button class="profile-item" @click="panel = 'appearance'">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
        <span class="profile-item-label">外观</span>
        <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      <button class="profile-item" @click="panel = 'update'">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12a9 9 0 1 1-9-9" />
          <path d="M21 3v6h-6" />
        </svg>
        <span class="profile-item-label">检查更新</span>
        <span v-if="updater.state.value.status === 'available'" class="profile-badge">新</span>
        <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      <button class="profile-item danger" @click="panel = 'logout'">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        <span class="profile-item-label">退出登录</span>
        <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
    </div>

    <div v-else-if="panel === 'settings'" class="profile-sub">
      <button class="back-btn" @click="panel = 'root'">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        设置
      </button>
      <div class="sub-body">
        <div class="sub-row">
          <div>
            <div class="sub-label">开机自启动</div>
            <div class="sub-hint">登录系统后自动运行 Andol</div>
          </div>
          <label class="switch">
            <input type="checkbox" :checked="settingStore.settings.autoLaunch" @change="(e) => (settingStore.settings.autoLaunch = (e.target as HTMLInputElement).checked)" />
            <span class="slider" />
          </label>
        </div>
        <div class="sub-row">
          <div>
            <div class="sub-label">窗口置顶</div>
            <div class="sub-hint">始终显示在其他窗口之上</div>
          </div>
          <label class="switch">
            <input type="checkbox" :checked="settingStore.settings.alwaysOnTop" @change="(e) => { settingStore.settings.alwaysOnTop = (e.target as HTMLInputElement).checked; toggleTop() }" />
            <span class="slider" />
          </label>
        </div>
      </div>
    </div>

    <div v-else-if="panel === 'appearance'" class="profile-sub">
      <button class="back-btn" @click="panel = 'root'">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        外观
      </button>
      <div class="sub-body">
        <div class="sub-row column">
          <div>
            <div class="sub-label">界面主题</div>
            <div class="sub-hint">浅色 / 深色 / 跟随系统</div>
          </div>
          <div class="segmented">
            <button
              v-for="opt in themeOptions"
              :key="opt.value"
              :class="{ active: settingStore.settings.theme === opt.value }"
              @click="settingStore.setTheme(opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>
        <div class="sub-row column">
          <div>
            <div class="sub-label">字体大小</div>
            <div class="sub-hint">调整界面文字显示大小</div>
          </div>
          <div class="segmented">
            <button
              v-for="opt in fontSizeOptions"
              :key="opt.value"
              :class="{ active: settingStore.settings.fontSize === opt.value }"
              @click="settingStore.setFontSize(opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="panel === 'update'" class="profile-sub">
      <button class="back-btn" @click="panel = 'root'">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        检查更新
      </button>
      <div class="sub-body">
        <div class="update-version">
          <span>当前版本</span>
          <strong>{{ updater.state.value.currentVersion }}</strong>
        </div>
        <div class="update-status-line">
          <span :class="['update-status', updater.state.value.status]">{{ updateStatusText }}</span>
        </div>
        <div v-if="updater.state.value.status === 'downloading'" class="progress-track">
          <div class="progress-fill" :style="{ width: updater.state.value.progress + '%' }" />
        </div>
        <div v-if="updater.state.value.notes" class="update-notes">{{ updater.state.value.notes }}</div>
        <div class="update-actions">
          <button class="btn" :disabled="updater.busy.value" @click="updater.check">检查更新</button>
          <button v-if="updater.state.value.status === 'available'" class="btn" :disabled="updater.busy.value" @click="updater.download">下载更新</button>
          <button v-if="updater.state.value.status === 'downloaded'" class="btn primary" :disabled="updater.busy.value" @click="updater.install">安装并重启</button>
        </div>
      </div>
    </div>

    <div v-else class="profile-sub">
      <button class="back-btn" @click="panel = 'root'">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        退出登录
      </button>
      <div class="sub-body logout-body">
        <p class="logout-tip">确定要退出登录吗？退出后需要重新登录才能继续使用。</p>
        <div class="update-actions">
          <button class="btn" @click="panel = 'root'">取消</button>
          <button class="btn danger-btn" @click="confirmLogout">退出登录</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.profile-panel {
  width: 288px;
  max-height: 70vh;
  overflow-y: auto;
  border-radius: 12px;
  background: var(--bg-panel, #fff);
  border: 1px solid var(--border, #ececee);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.16);
  color: var(--text-primary, #1f1f1f);

  &::-webkit-scrollbar {
    width: 5px;
  }
  &::-webkit-scrollbar-thumb {
    background: #dcdce0;
    border-radius: 3px;
  }
}

.profile-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid var(--border, #f0f0f1);

  .profile-avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: linear-gradient(135deg, #6a8fd6, #8ea9d8);
    color: #fff;
    font-size: calc(17px * var(--font-scale, 1));
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .profile-name {
    font-size: calc(14px * var(--font-scale, 1));
    font-weight: 600;
  }
  .profile-account {
    font-size: calc(11px * var(--font-scale, 1));
    color: #9a9a9e;
    margin-top: 2px;
  }
}

.profile-menu {
  padding: 6px;
}

.profile-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 11px 10px;
  border-radius: 8px;
  font-size: calc(13.5px * var(--font-scale, 1));
  color: inherit;
  text-align: left;

  &:hover {
    background: var(--bg-hover, #f5f5f6);
  }

  &.danger {
    .profile-item-label {
      color: #e54545;
    }
  }

  > svg {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    color: #666;
  }
  &.danger > svg {
    color: #e54545;
  }

  .profile-item-label {
    flex: 1;
  }

  .chevron {
    width: 14px;
    height: 14px;
    color: #b0b0b4;
  }

  .profile-badge {
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 9px;
    background: #f04a4a;
    color: #fff;
    font-size: calc(10px * var(--font-scale, 1));
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}

.profile-sub {
  .back-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    padding: 12px 14px;
    font-size: calc(13.5px * var(--font-scale, 1));
    font-weight: 600;
    color: inherit;
    border-bottom: 1px solid var(--border, #f0f0f1);
    svg {
      width: 15px;
      height: 15px;
    }
    &:hover {
      background: var(--bg-hover, #f5f5f6);
    }
  }

  .sub-body {
    padding: 6px 16px 16px;
  }
}

.sub-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid var(--border, #f5f5f6);
  &:last-child {
    border-bottom: none;
  }

  &.column {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .sub-label {
    font-size: calc(13px * var(--font-scale, 1));
  }
  .sub-hint {
    font-size: calc(11px * var(--font-scale, 1));
    color: #9a9a9e;
    margin-top: 3px;
  }
}

.switch {
  position: relative;
  display: inline-block;
  width: 40px;
  height: 22px;
  flex-shrink: 0;
  input {
    opacity: 0;
    width: 0;
    height: 0;
  }
  .slider {
    position: absolute;
    inset: 0;
    border-radius: 11px;
    background: #d6d6da;
    cursor: pointer;
    transition: background 0.16s ease;
    &::before {
      content: '';
      position: absolute;
      left: 2px;
      top: 2px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
      transition: transform 0.16s ease;
    }
  }
  input:checked + .slider {
    background: #2f6df6;
    &::before {
      transform: translateX(18px);
    }
  }
}

.segmented {
  display: flex;
  gap: 4px;
  padding: 3px;
  border-radius: 8px;
  background: var(--bg-subtle, #f1f1f3);

  button {
    flex: 1;
    padding: 6px 0;
    border-radius: 6px;
    font-size: calc(11.5px * var(--font-scale, 1));
    color: #6b6b70;
    white-space: nowrap;
    &:hover {
      color: #2f2f31;
    }
    &.active {
      background: #fff;
      color: #1f1f1f;
      font-weight: 500;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }
  }
}

.update-version {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 0 6px;
  font-size: calc(12.5px * var(--font-scale, 1));
  color: #6b6b70;
  strong {
    color: #1f1f1f;
    font-weight: 600;
  }
}

.update-status-line {
  padding: 2px 0;
}

.update-status {
  font-size: calc(12px * var(--font-scale, 1));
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
  background: var(--bg-subtle, #f7f7f8);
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

.btn {
  padding: 7px 14px;
  border: 1px solid #e4e4e6;
  border-radius: 7px;
  background: var(--bg-panel, #fff);
  color: #2f2f31;
  font-size: calc(12px * var(--font-scale, 1));
  &:hover {
    background: var(--bg-hover, #f6f6f7);
  }
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  &.primary {
    background: #1d1d1f;
    border-color: #1d1d1f;
    color: #fff;
    &:hover {
      background: #333;
    }
  }
  &.danger-btn {
    background: #e54545;
    border-color: #e54545;
    color: #fff;
    &:hover {
      background: #d13a3a;
    }
  }
}

.logout-tip {
  font-size: calc(12.5px * var(--font-scale, 1));
  color: #6b6b70;
  line-height: 1.6;
  padding: 14px 0 4px;
}
</style>
