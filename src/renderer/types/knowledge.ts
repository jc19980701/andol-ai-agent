/**
 * 知识库相关类型
 */

export interface Knowledge {
  id: string
  name: string
  description?: string
  docCount: number
  totalTokens?: number
  createdAt: number
  updatedAt: number
}

export interface KnowledgeFile {
  id: string
  knowledgeId: string
  name: string
  size: number
  type: string
  /** 处理状态：pending / processing / done / error */
  status: 'pending' | 'processing' | 'done' | 'error'
  /** 进度 0-100 */
  progress?: number
  createdAt: number
}

export interface KnowledgeCreateRequest {
  name: string
  description?: string
}
