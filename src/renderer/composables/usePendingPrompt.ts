import { ref } from 'vue'

/** 跨页面传递“待发送/预填”的提示词 */
const pendingPrompt = ref('')

export function usePendingPrompt() {
  function setPrompt(text: string) {
    pendingPrompt.value = text
  }

  function takePrompt() {
    const text = pendingPrompt.value
    pendingPrompt.value = ''
    return text
  }

  return { pendingPrompt, setPrompt, takePrompt }
}
