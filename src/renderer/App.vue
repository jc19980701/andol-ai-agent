<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { useChatStore } from './stores'
import { useToast } from './composables/useToast'
import { useUpdater } from './composables/useUpdater'
import ProfileMenu from './components/ProfileMenu.vue'

const route = useRoute()
const router = useRouter()
const chatStore = useChatStore()
const toast = useToast()
useUpdater()

const sidebarCollapsed = ref(false)
const searchOpen = ref(false)
const searchQuery = ref('')
const searchInput = ref<HTMLInputElement | null>(null)
const profileOpen = ref(false)
const userName = '陈屿'

// 设计稿原生图标（提取自 MasterGo 组件内部矢量图层）
const menuItems = [
  { label: '新建任务', path: '/chat', action: 'new', icon: './icons/real-menu-new.svg' },
  { label: '技能', path: '/skills', icon: './icons/real-menu-skill.svg' },
  { label: '连接器', path: '/connector', icon: './icons/real-menu-connect.svg' },
]

// 与设计稿「最近」列表完全一致的 3 个会话
const seedSessions = ['客户反馈数据分析', '将PDF转为Word格式', '咨询交通事故处理流程']

onMounted(() => {
  if (chatStore.sessions.length === 0) {
    // createSession 用 unshift：reverse 遍历让 seedSessions[0]（最新）最终排在最前
    ;[...seedSessions].reverse().forEach((title) => {
      const session = chatStore.createSession(title)
      // 时间精确对应设计稿：2小时前 / 1天前 / 7天前
      const pos = seedSessions.indexOf(title)
      const hours = pos === 0 ? 2 : pos === 1 ? 24 : 168
      session.updatedAt = Date.now() - hours * 3600_000
    })
    chatStore.selectSession(chatStore.sessions[0].id)
  }
})

function timeLabel(ts: number) {
  const minutes = Math.max(1, Math.round((Date.now() - ts) / 60_000))
  if (minutes < 60) return `${minutes}分钟前`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}小时前`
  return `${Math.round(hours / 24)}天前`
}

// 设计稿固定展示 3 条会话，无「查看更多」入口
const visibleSessions = computed(() => chatStore.sessions.slice(0, 3))

function go(item: (typeof menuItems)[number]) {
  if (item.action === 'new') {
    chatStore.createSession('新对话')
  }
  router.push(item.path)
}

function openSession(id: string) {
  chatStore.selectSession(id)
  router.push('/chat')
}

const searchResults = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return chatStore.sessions.slice(0, 8)
  return chatStore.sessions.filter((s) => s.title.toLowerCase().includes(q))
})

async function openSearch() {
  searchOpen.value = true
  await nextTick()
  searchInput.value?.focus()
}

function pickSearchResult(id: string) {
  openSession(id)
  searchOpen.value = false
  searchQuery.value = ''
}

function handleLogout() {
  profileOpen.value = false
  toast.show('已退出登录')
}
</script>

<template>
  <div class="app-shell" :class="{ 'sidebar-hidden': sidebarCollapsed }">
    <aside class="sidebar">
      <div class="sidebar-head">
        <!-- 设计稿原生 Andol Logo（含山形 A 图形） -->
        <img class="brand-logo" :src="'./icons/real-andol-logo.svg'" alt="Andol" />
        <div class="head-actions">
          <button class="head-icon" title="收起侧边栏" @click="sidebarCollapsed = true">
            <img :src="'./icons/real-sidebar-collapse.svg'" alt="" width="24" height="24" />
          </button>
          <button class="head-icon" title="搜索会话" @click="openSearch">
            <img :src="'./icons/real-search.svg'" alt="" width="16" height="16" />
          </button>
        </div>
      </div>

      <nav class="menu">
        <button
          v-for="item in menuItems"
          :key="item.label"
          class="menu-item"
          :class="{
            primary: item.action === 'new',
            active: route.path === item.path,
          }"
          @click="go(item)"
        >
          <img class="menu-icon" :src="item.icon" alt="" />
          <span class="menu-label">{{ item.label }}</span>
        </button>
      </nav>

      <div class="section-title">最近</div>
      <div class="session-list">
        <button
          v-for="session in visibleSessions"
          :key="session.id"
          class="session-item"
          @click="openSession(session.id)"
        >
          <span class="session-title">{{ session.title }}</span>
          <span class="session-time">{{ timeLabel(session.updatedAt) }}</span>
        </button>
      </div>

      <div class="sidebar-bottom">
        <div class="user-row">
          <button class="user-entry" @click="profileOpen = true">
            <div class="user-avatar">陈</div>
            <span class="user-name">陈屿</span>
          </button>
        </div>
      </div>
    </aside>

    <!-- 侧边栏收起后，左边缘出现的展开入口（与收起按钮对应） -->
    <button class="sidebar-reopen" title="展开侧边栏" @click="sidebarCollapsed = false">
      <img :src="'./icons/real-corner.svg'" alt="" width="24" height="24" />
    </button>

    <main class="main-area">
      <!-- 设计稿右上角图标（原生 SVG 资源），点击展开侧边栏。
           Skills 页右上角是工具栏（搜索/已安装/添加技能），此图标会压在按钮上，故该页隐藏；
           侧边栏收起时左边缘的 .sidebar-reopen 仍可展开。 -->
      <button
        v-if="route.path !== '/skills'"
        class="corner-icon-btn"
        title="展开侧边栏"
        @click="sidebarCollapsed = false"
      >
        <img class="corner-icon" :src="'./icons/real-corner.svg'" alt="" />
      </button>
      <div class="main-content">
        <RouterView />
      </div>
    </main>

    <div v-if="searchOpen" class="modal-backdrop" @click="searchOpen = false">
      <div class="search-modal" @click.stop>
        <div class="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input ref="searchInput" v-model="searchQuery" placeholder="搜索会话" @keydown.esc="searchOpen = false" />
          <kbd>ESC</kbd>
        </div>
        <div class="search-results">
          <button v-for="item in searchResults" :key="item.id" @click="pickSearchResult(item.id)">
            <span>{{ item.title }}</span>
            <small>{{ timeLabel(item.updatedAt) }}</small>
          </button>
          <div v-if="!searchResults.length" class="empty-result">没有找到相关会话</div>
        </div>
      </div>
    </div>

    <div v-if="profileOpen" class="profile-layer" @click="profileOpen = false">
      <div class="profile-anchor" @click.stop>
        <ProfileMenu :user-name="userName" @close="profileOpen = false" @logout="handleLogout" />
      </div>
    </div>

    <div class="toast-stack">
      <div v-for="item in toast.items" :key="item.id" class="toast">{{ item.text }}</div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.app-shell {
  position: relative;
  display: flex;
  width: 100vw;
  height: 100vh;
  background: #fff;
  color: #1f1f1f;
  font-size: calc(13px * var(--font-scale, 1));
  overflow: hidden;
  /* 收起侧边栏后，页面标题需右移避开左上角的展开入口（x14~50） */
  --page-title-offset: 0px;
}
.app-shell.sidebar-hidden {
  --page-title-offset: 40px;
}

.sidebar {
  flex: 0 0 280px;
  width: 280px;
  min-width: 280px;
  height: 100%;
  background: #f7f7f7;
  border-right: 1px solid #f2f2f2;
  /* 设计稿：侧边栏文字统一 Source Han Sans */
  font-family: 'Source Han Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  /* 设计稿是 280×1080 固定画布、元素用绝对坐标标注，这里按坐标定位以精确还原间距 */
  position: relative;
  padding: 0;
  overflow: hidden;
  /* 丝滑收起/展开：宽度与 flex-basis 同步过渡，内部绝对定位元素被裁切而非重排 */
  transition:
    width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    min-width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    flex-basis 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.22s ease,
    border-color 0.3s ease;
}

.sidebar-head {
  /* 设计稿：logo left24 top24 99.44×25；图标组 left196 top22 60×36 */
  position: relative;
  height: 74px;

  .brand-logo {
    position: absolute;
    left: 24px;
    top: 24px;
    width: 99px;
    height: 25px;
    display: block;
  }
  /* 设计稿：容器117879 left196 top22，内含两个图标（收起24×24 / 搜索16×16） */
  .head-actions {
    position: absolute;
    left: 196px;
    top: 22px;
    height: 36px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .head-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    opacity: 1;
    &:hover {
      opacity: 0.8;
    }
  }
}

.menu {
  /* 不建立定位上下文，子项坐标直接相对 .sidebar，与设计稿绝对坐标一致 */

  /* 设计稿三个菜单项：新建任务 left12 top74 256×32；技能 left24 top126；连接器 left24 top170。
     选中态（设计稿截图）：整条 256×32 圆角9 灰底 #EBEBEB + 文字粗体；
     未选中：无底常规字；hover：整条浅灰底。三项统一用 ::before 画整条底，避免只高亮文字小块。 */
  .menu-item {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 8px;
    height: 24px;
    padding: 0;
    border-radius: 9px;
    /* 设计稿：菜单 14px / 24px */
    font-size: calc(14px * var(--font-scale, 1));
    line-height: 24px;
    font-weight: 400;
    color: #000;
    text-align: left;

    /* 三项统一：可点击热区 = 整条 256×32（与设计稿灰底条一致），
       这样点灰底条任意位置都能切换功能，不再只有点文字才生效。
       图标/文字用 left padding 定位到设计稿坐标（技能/连接器图标相对 sidebar x24）。 */
    left: 12px;
    width: 256px;
    height: 32px;
    box-sizing: border-box;
    padding: 0 12px;

    &.primary {
      top: 74px;
    }
    &:not(.primary):nth-of-type(2) {
      top: 122px; /* 原 126 + 高24 → 图标中心 y138；现高32 top122 → 中心仍 138 */
    }
    &:not(.primary):nth-of-type(3) {
      top: 166px; /* 同理保持图标中心 y182 */
    }

    /* 选中态整条灰底 + 文字粗体；hover 整条浅灰底（比选中浅一档，明显但不抢眼）。
       直接画在按钮上，不再用伪元素。 */
    background: transparent;
    transition: background 0.15s ease;
    &:hover {
      background: #efefef;
    }
    &.active,
    &.active:hover {
      background: #ebebeb;
    }
    &.active {
      font-weight: 700;
    }
  }
  .menu-icon {
    width: 16px;
    height: 16px;
    display: block;
    flex-shrink: 0;
  }
  .menu-label {
    flex: 1;
    white-space: nowrap;
  }
  .menu-tag {
    font-size: calc(10px * var(--font-scale, 1));
    color: #8a8a8e;
    letter-spacing: 0.2px;
    padding: 2px 6px;
    border-radius: 6px;
    background: #ececed;
  }
}

/* 设计稿：「最近」left24 top226 28×24 */
.section-title {
  position: absolute;
  left: 24px;
  top: 226px;
  height: 24px;
  font-size: calc(14px * var(--font-scale, 1));
  line-height: 24px;
  font-weight: 400;
  color: #000;
}

/* 设计稿：会话列表 left24 top258 232×96，3 行各 24px、行距 12px */
.session-list {
  position: absolute;
  left: 24px;
  top: 258px;
  width: 232px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.session-item {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 232px;
  height: 24px;
  padding: 0;
  border-radius: 7px;
  /* 设计稿：会话标题 14px / 24px */
  font-size: calc(14px * var(--font-scale, 1));
  line-height: 24px;
  font-weight: 400;
  color: rgba(0, 0, 0, 0.9);
  text-align: left;

  &:hover {
    background: #f6f6f7;
  }

    &.active {
      background: transparent;
      color: rgba(0, 0, 0, 0.9);
    }

    .session-title {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .session-time {
    flex-shrink: 0;
    /* 设计稿：会话时间 11px / 24px，右对齐到 x257 */
    font-size: calc(11px * var(--font-scale, 1));
    line-height: 24px;
    color: rgba(0, 0, 0, 0.5);
  }
  .session-spark {
    flex-shrink: 0;
  }
}

.session-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 8px 2px;
  flex-shrink: 0;

  button {
    font-size: calc(14.5px * var(--font-scale, 1));
    color: #2f2f31;
    &:hover {
      color: #000;
    }
  }
  .action-divider {
    width: 1px;
    height: 15px;
    background: #d8d8da;
  }
}

.group-title {
  padding-top: 10px;
}

.group-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  font-size: calc(14px * var(--font-scale, 1));
  color: #1f1f1f;
  border-radius: 5px;
  text-align: left;
  &:hover {
    background: #f6f6f7;
  }
  svg {
    width: 18px;
    height: 18px;
  }
}

.group-children {
  display: flex;
  flex-direction: column;
  margin-top: 2px;

  .group-child {
    display: flex;
    align-items: center;
    gap: 4px;
    width: 100%;
    min-height: 34px;
    padding: 6px 8px 6px 38px;
    border-radius: 6px;
    font-size: calc(15px * var(--font-scale, 1));
    color: #454548;
    text-align: left;

    &:hover {
      background: #f6f6f7;
    }
    &.active {
      color: #1f1f1f;
    }
    span {
      flex: 1;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .session-spark {
      flex-shrink: 0;
    }
  }
}

/* 设计稿：组件4 left12 top1020 256×44，顶部 1px #D8D8D8 分隔线 */
.sidebar-bottom {
  position: absolute;
  left: 12px;
  bottom: 16px;
  width: 256px;
  height: 44px;
  border-top: 1px solid #d8d8d8;
  box-sizing: border-box;
}

.user-row {
  position: relative;
  height: 100%;

  /* 设计稿：头像 x4 y16（相对组件4）28×28；用户名 x44 y21 → 绝对 x56 */
  .user-entry {
    position: absolute;
    left: 4px;
    top: 15px;
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 0;
    border-radius: 8px;
    &:hover {
      background: #f1f1f2;
    }
  }

  .user-avatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: #b9b9b9;
    color: #fff;
    font-family: Inter, sans-serif;
    font-weight: 700;
    /* 设计稿：头像字 13px / Inter / 700 */
    font-size: calc(13px * var(--font-scale, 1));
    line-height: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .user-name {
    /* 设计稿：用户名 12px / 18px */
    font-size: calc(12px * var(--font-scale, 1));
    line-height: 18px;
    font-weight: 400;
    color: #172033;
    white-space: nowrap;
  }
}

.main-area {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
  position: relative;
}

/* 设计稿右上角 24x24 图标，距右边 34px、顶部 16px */
.corner-icon-btn {
  position: absolute;
  top: 16px;
  right: 34px;
  width: 24px;
  height: 24px;
  z-index: 5;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.corner-icon {
  width: 24px;
  height: 24px;
  opacity: 1;
  &:hover {
    opacity: 0.8;
  }
}

.main-content {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.sidebar-hidden .sidebar {
  flex-basis: 0;
  width: 0;
  min-width: 0;
  opacity: 0;
  border-color: transparent;
}

/* 收起后左边缘的展开入口：淡入 + 滑入，与侧边栏收起动画衔接 */
.sidebar-reopen {
  position: absolute;
  left: 14px;
  top: 20px;
  width: 36px;
  height: 36px;
  z-index: 6;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  padding: 0;
  opacity: 0;
  transform: translateX(-12px);
  pointer-events: none;
  transition:
    opacity 0.2s ease,
    transform 0.28s cubic-bezier(0.4, 0, 0.2, 1),
    background 0.15s ease;

  img {
    width: 24px;
    height: 24px;
    display: block;
  }
  &:hover {
    background: #f0f0f1;
  }
}

.sidebar-hidden .sidebar-reopen {
  opacity: 1;
  transform: translateX(0);
  pointer-events: auto;
  /* 等侧边栏收起动画过半再淡入，避免两个动画抢视觉焦点 */
  transition-delay: 0.14s;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(0, 0, 0, 0.28);
  display: flex;
  justify-content: center;
  padding-top: 14vh;
}

.profile-layer {
  position: fixed;
  inset: 0;
  z-index: 40;
}

.profile-anchor {
  position: absolute;
  left: 292px;
  bottom: 20px;
}.search-modal {
  width: min(560px, 90vw);
  height: fit-content;
  max-height: 60vh;
  overflow: hidden;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.2);
}

.search-box {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid #eee;

  svg {
    color: #999;
  }
  input {
    flex: 1;
    border: none;
    outline: none;
    font-size: calc(13px * var(--font-scale, 1));
  }
  kbd {
    font-size: calc(10px * var(--font-scale, 1));
    color: #aaa;
    border: 1px solid #e2e2e4;
    border-radius: 4px;
    padding: 1px 5px;
  }
}

.search-results {
  max-height: 42vh;
  overflow-y: auto;
  padding: 6px;

  button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 9px 10px;
    border-radius: 6px;
    font-size: calc(12px * var(--font-scale, 1));
    text-align: left;
    &:hover {
      background: #f5f5f6;
    }
    small {
      color: #aaa;
      font-size: calc(10px * var(--font-scale, 1));
    }
  }
  .empty-result {
    padding: 24px;
    text-align: center;
    color: #aaa;
    font-size: calc(12px * var(--font-scale, 1));
  }
}

.toast-stack {
  position: fixed;
  top: 18px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}

.toast {
  padding: 8px 16px;
  border-radius: 8px;
  background: rgba(28, 28, 30, 0.92);
  color: #fff;
  font-size: calc(12px * var(--font-scale, 1));
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.15);
  animation: toast-in 0.18s ease;
}

@keyframes toast-in {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
