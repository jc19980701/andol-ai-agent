import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ChatSession, ChatMessage } from '../types'

export const useChatStore = defineStore('chat', () => {
  const sessions = ref<ChatSession[]>([])
  const activeSessionId = ref<string | null>(null)
  const messagesMap = ref<Record<string, ChatMessage[]>>({})
  const isStreaming = ref(false)

  const activeSession = computed(() =>
    sessions.value.find((s) => s.id === activeSessionId.value) || null,
  )

  const activeMessages = computed(() =>
    activeSessionId.value ? messagesMap.value[activeSessionId.value] || [] : [],
  )

  function createSession(title = '新对话'): ChatSession {
    const session: ChatSession = {
      id: `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      title,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    sessions.value.unshift(session)
    messagesMap.value[session.id] = []
    activeSessionId.value = session.id
    return session
  }

  function selectSession(id: string) {
    activeSessionId.value = id
  }

  function addMessage(sessionId: string, message: ChatMessage) {
    if (!messagesMap.value[sessionId]) {
      messagesMap.value[sessionId] = []
    }
    messagesMap.value[sessionId].push(message)
  }

  function updateMessage(sessionId: string, messageId: string, updates: Partial<ChatMessage>) {
    const list = messagesMap.value[sessionId]
    if (!list) return
    const idx = list.findIndex((m) => m.id === messageId)
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...updates }
    }
  }

  function deleteSession(id: string) {
    sessions.value = sessions.value.filter((s) => s.id !== id)
    delete messagesMap.value[id]
    if (activeSessionId.value === id) {
      activeSessionId.value = sessions.value[0]?.id || null
    }
  }

  function renameSession(id: string, title: string) {
    const session = sessions.value.find((s) => s.id === id)
    if (session) {
      session.title = title
      session.updatedAt = Date.now()
    }
  }

  return {
    sessions,
    activeSessionId,
    messagesMap,
    isStreaming,
    activeSession,
    activeMessages,
    createSession,
    selectSession,
    addMessage,
    updateMessage,
    deleteSession,
    renameSession,
  }
})
