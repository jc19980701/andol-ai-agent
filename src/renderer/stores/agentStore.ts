import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Agent } from '../types'

export const useAgentStore = defineStore('agent', () => {
  const agents = ref<Agent[]>([
    {
      id: 'agent_default',
      name: '通用助手',
      description: '全能型 AI 助手',
      prompt: '你是一个友好、专业的 AI 助手。',
      builtin: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  ])

  const activeAgentId = ref<string | null>(null)

  const activeAgent = () => agents.value.find((a) => a.id === activeAgentId.value) || null

  function addAgent(agent: Agent) {
    agents.value.unshift(agent)
  }

  function updateAgent(id: string, updates: Partial<Agent>) {
    const item = agents.value.find((a) => a.id === id)
    if (item) {
      Object.assign(item, updates, { updatedAt: Date.now() })
    }
  }

  function removeAgent(id: string) {
    agents.value = agents.value.filter((a) => a.id !== id || a.builtin)
  }

  function selectAgent(id: string | null) {
    activeAgentId.value = id
  }

  return {
    agents,
    activeAgentId,
    activeAgent,
    addAgent,
    updateAgent,
    removeAgent,
    selectAgent,
  }
})
