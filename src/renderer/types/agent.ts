/**
 * Agent 智能体相关类型
 */

export interface Agent {
  id: string
  name: string
  description: string
  avatar?: string
  prompt: string
  modelConfig?: AgentModelConfig
  knowledgeIds?: string[]
  builtin?: boolean
  createdAt: number
  updatedAt: number
}

export interface AgentModelConfig {
  provider: string
  model: string
  temperature?: number
  maxTokens?: number
}

export interface AgentCreateRequest {
  name: string
  description?: string
  avatar?: string
  prompt: string
  modelConfig?: AgentModelConfig
  knowledgeIds?: string[]
}
