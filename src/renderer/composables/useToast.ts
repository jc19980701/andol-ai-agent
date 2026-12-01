import { reactive } from 'vue'

export interface ToastItem {
  id: number
  text: string
}

const state = reactive<{ items: ToastItem[] }>({ items: [] })

export function useToast() {
  function show(text: string) {
    const id = Date.now() + Math.random()
    state.items.push({ id, text })
    window.setTimeout(() => {
      const index = state.items.findIndex((item) => item.id === id)
      if (index !== -1) state.items.splice(index, 1)
    }, 2400)
  }

  return {
    items: state.items,
    show,
  }
}
