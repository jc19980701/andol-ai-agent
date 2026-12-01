import { ref, watch, type Ref } from 'vue'

/** 带 localStorage 持久化的响应式引用 */
export function useStorageRef<T>(key: string, initial: T): Ref<T> {
  let parsed: T = initial
  try {
    const raw = localStorage.getItem(key)
    if (raw !== null) parsed = JSON.parse(raw) as T
  } catch {
    // 数据损坏时回退到默认值
  }

  const value = ref(parsed) as Ref<T>

  watch(
    value,
    (next) => {
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // 存储不可用时静默降级
      }
    },
    { deep: true },
  )

  return value
}
