/**
 * 支持的 AI 模型常量
 */

export interface ModelProvider {
  name: string
  label: string
  defaultBaseURL: string
  models: string[]
}

export const modelProviders: ModelProvider[] = [
  {
    name: 'openai',
    label: 'OpenAI',
    defaultBaseURL: 'https://api.openai.com/v1',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  },
  {
    name: 'deepseek',
    label: 'DeepSeek',
    defaultBaseURL: 'https://api.deepseek.com/v1',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  {
    name: 'anthropic',
    label: 'Anthropic',
    defaultBaseURL: 'https://api.anthropic.com/v1',
    models: ['claude-3-5-sonnet', 'claude-3-haiku'],
  },
  {
    name: 'custom',
    label: '自定义',
    defaultBaseURL: '',
    models: [],
  },
]
