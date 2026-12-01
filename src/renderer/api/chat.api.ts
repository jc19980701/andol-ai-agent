import type { ChatRequest } from '../types'
import { http } from './request'

/**
 * 聊天相关 API
 */

/** 发送聊天请求（非流式） */
export function sendChatMessage(data: ChatRequest) {
  return http<{ messageId: string; content: string }>({
    url: '/chat/completions',
    method: 'POST',
    data,
  })
}
