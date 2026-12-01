/**
 * 聊天相关类型
 */

export interface ChatMessage {
  id: string
  sessionId: string
  /** 角色：user / assistant / system */
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: number
  streaming?: boolean
  attachments?: Attachment[]
}

export interface Attachment {
  id: string
  name: string
  size: number
  type: string
  url?: string
}

export interface ChatSession {
  id: string
  title: string
  agentId?: string
  knowledgeIds?: string[]
  createdAt: number
  updatedAt: number
}

export interface ChatRequest {
  sessionId: string
  message: string
  agentId?: string
  knowledgeIds?: string[]
  stream?: boolean
}

export interface ChatResponse {
  messageId: string
  content: string
  done: boolean
}
