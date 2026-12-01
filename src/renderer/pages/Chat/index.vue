<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import ChatComposer from '../../components/ChatComposer.vue'
import { useChatStore } from '../../stores'
import { useToast } from '../../composables/useToast'
import { usePendingPrompt } from '../../composables/usePendingPrompt'
import { callLocalTool } from '../../tools/localTools'

const chatStore = useChatStore()
const toast = useToast()
const pending = usePendingPrompt()
const messagesContainer = ref<HTMLElement | null>(null)
const composerRef = ref<InstanceType<typeof ChatComposer> | null>(null)
const streaming = ref(false)

const quickActions = ['安全隐患识别', '责任倒查推演']
// 设计稿 1020:31049：首标签选中（黑底白字），点击可切换选中态
const activeAction = ref<string | null>(quickActions[0])

onMounted(async () => {
  if (chatStore.sessions.length === 0) chatStore.createSession('新对话')
  const prompt = pending.takePrompt()
  if (prompt) {
    await nextTick()
    composerRef.value?.setPrompt(prompt)
  }
})

watch(
  () => chatStore.activeMessages.length,
  async () => {
    await nextTick()
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  },
)

async function handleSend(payload: { text: string; attachments: string[] }) {
  const { text, attachments } = payload
  if (streaming.value || (!text && !attachments.length)) return
  const sessionId = chatStore.activeSessionId
  if (!sessionId) return

  if (chatStore.activeSession?.title === '新对话') {
    chatStore.renameSession(sessionId, (text || attachments[0]).slice(0, 24))
  }

  const content = [text, ...attachments.map((name) => `[附件] ${name}`)].filter(Boolean).join('\n')
  chatStore.addMessage(sessionId, {
    id: `msg_${Date.now()}`,
    sessionId,
    role: 'user',
    content,
    createdAt: Date.now(),
  })

  streaming.value = true
  try {
    // 对话文本中的 /file、/terminal 等指令直接调用本地能力
    const tool = await callLocalTool(text)
    let reply: string
    if (tool.handled) {
      reply = `已调用本地工具：\n${tool.text}`
    } else {
      await new Promise((resolve) => setTimeout(resolve, 450))
      reply = `收到你的消息：“${text || attachments.join('、')}”\n\n这是安豆智能体的演示回复，后续可接入真实模型。`
    }
    chatStore.addMessage(sessionId, {
      id: `msg_${Date.now()}_ai`,
      sessionId,
      role: 'assistant',
      content: reply,
      createdAt: Date.now(),
    })
  } finally {
    streaming.value = false
  }
}

function useQuickAction(action: string) {
  // 点击已选中标签则取消选中；标签只切换选中态，不往输入框填文字
  activeAction.value = activeAction.value === action ? null : action
}

async function copyMessage(content: string) {
  try {
    await navigator.clipboard.writeText(content)
    toast.show('已复制到剪贴板')
  } catch {
    toast.show('复制失败，请手动选择文本')
  }
}

function regenerate(messageId: string, sessionId: string) {
  chatStore.updateMessage(sessionId, messageId, {
    content: '已重新生成：这是安豆智能体的演示回复，后续可接入真实模型。',
  })
  toast.show('已重新生成回复')
}
</script>

<template>
  <div class="chat-page">
    <!-- 空会话：欢迎页 -->
    <div v-if="chatStore.activeMessages.length === 0" class="welcome-page">
      <div class="welcome-center">
        <h1 class="welcome-title">Andol，安途相伴</h1>
        <div class="quick-actions">
          <button
            v-for="action in quickActions"
            :key="action"
            class="quick-chip"
            :class="{ selected: activeAction === action }"
            @click="useQuickAction(action)"
          >{{ action }}</button>
        </div>

        <div class="welcome-card">
          <ChatComposer ref="composerRef" @send="handleSend" @toast="toast.show" />
        </div>
      </div>
    </div>

    <!-- 有消息：对话页 -->
    <template v-else>
      <div ref="messagesContainer" class="messages-area">
        <div class="messages-list">
          <div
            v-for="msg in chatStore.activeMessages"
            :key="msg.id"
            class="message"
            :class="msg.role"
          >
            <div v-if="msg.role === 'assistant'" class="assistant-avatar">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7l1.4 3.6L17 12l-3.6 1.4L12 17l-1.4-3.6L7 12l3.6-1.4L12 7z" />
              </svg>
            </div>
            <div class="message-body">
              <div v-if="msg.role === 'assistant'" class="assistant-name">Andol</div>
              <div class="message-content">{{ msg.content }}</div>
              <div v-if="msg.role === 'assistant'" class="message-status">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                已处理 4s
                <span class="message-actions">
                  <button title="复制" @click="copyMessage(msg.content)">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
                      <rect x="9" y="9" width="11" height="11" rx="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  </button>
                  <button title="重新生成" @click="regenerate(msg.id, msg.sessionId)">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
                      <path d="M20 11a8 8 0 1 0-2.3 6.7" />
                      <path d="M20 5v6h-6" />
                    </svg>
                  </button>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="composer-area">
        <div class="composer-inner">
          <ChatComposer ref="composerRef" compact @send="handleSend" @toast="toast.show" />
          <div class="disclaimer">内容由 AI 生成，请核实重要信息</div>
        </div>
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.chat-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
}

.welcome-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  /* 设计稿 1080 高画布：标题 top=245 → 22.7vh */
  padding-top: clamp(96px, 22.5vh, 243px);
  /* 窄窗口时给内容列留左右边距，避免输入框贴住窗口边缘；
     宽屏下 welcome-center 有 max-width:980 居中，此 padding 不影响设计稿布局 */
  padding-inline: clamp(24px, 3.5vw, 48px);
  box-sizing: border-box;
  overflow-y: auto;

  .welcome-center {
    width: 100%;
    max-width: 980px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
  }

  .welcome-title {
    font-size: calc(36px * var(--font-scale, 1));
    font-weight: 400;
    letter-spacing: 0;
    margin: 0 0 42px;
    color: #000000;
    line-height: 60px;
    text-align: center;
    /* 设计稿 1079:47250：标题整段统一 Source Han Sans */
    font-family: 'Source Han Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  }

  /* 设计稿：标签左对齐于输入框左缘，top=347，与标题间距 42px */
  .quick-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-start;
    gap: 12px;
    margin-bottom: 20px;
  }
  /* 设计稿 1020:39706/39711：选中态黑底白字无边框；未选中 #F7F7F7 底 + #DFE5EE 边框 */
  .quick-chip {
    width: 111px;
    height: 32px;
    box-sizing: border-box;
    border: 1px solid #dfe5ee;
    border-radius: 19px;
    background: #f7f7f7;
    color: rgba(0, 0, 0, 0.9);
    font-size: calc(14px * var(--font-scale, 1));
    font-family: 'Source Han Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    line-height: 30px;
    text-align: center;
    cursor: pointer;
    transition: background 0.15s, color 0.15s, border-color 0.15s;

    &.selected {
      background: #000000;
      border-color: #000000;
      color: #ffffff;
    }
    &:hover:not(.selected) {
      background: #eef1f5;
    }
  }

  .welcome-card {
    position: relative;
    width: 100%;
  }
}

.messages-area {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 28px 40px 20px;
}

.messages-list {
  max-width: 820px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.message {
  display: flex;
  align-items: flex-start;
  gap: 12px;

  &.user {
    justify-content: flex-end;
  }
}

.assistant-avatar {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #1f2229;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

.message-body {
  max-width: 76%;
  min-width: 0;
}

.assistant-name {
  font-size: calc(12px * var(--font-scale, 1));
  color: #8a8a8e;
  margin-bottom: 6px;
}

.message-content {
  font-size: calc(13px * var(--font-scale, 1));
  line-height: 1.85;
  color: #2a2a2c;
  white-space: pre-wrap;
  word-break: break-word;
}

.user .message-content {
  display: inline-block;
  padding: 10px 14px;
  background: #f4f4f5;
  border-radius: 12px;
  color: #262628;
}

.message-status {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 9px;
  font-size: calc(11px * var(--font-scale, 1));
  color: #a0a0a4;
}

.message-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: 10px;

  button {
    display: inline-flex;
    color: #a0a0a4;
    &:hover {
      color: #2f6df6;
    }
  }
}

.composer-area {
  flex-shrink: 0;
  padding: 12px 40px 48px;
  background: #fff;
}

.composer-inner {
  max-width: 910px;
  margin: 0 auto;
}

.disclaimer {
  text-align: center;
  font-size: calc(10.5px * var(--font-scale, 1));
  color: #b4b4b8;
  margin-top: 10px;
}

.welcome-disclaimer {
  width: 100%;
  margin-top: 12px;
  margin-bottom: 4px;
}
</style>
