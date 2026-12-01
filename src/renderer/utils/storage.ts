/**
 * Web 端 localStorage 封装
 * 提供类型安全的读写能力
 */
export function useStorage<T = unknown>(key: string) {
  const fullKey = `andol:${key}`

  function get(): T | null {
    try {
      const raw = localStorage.getItem(fullKey)
      if (!raw) return null
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  }

  function set(value: T) {
    try {
      localStorage.setItem(fullKey, JSON.stringify(value))
    } catch (e) {
      console.error('Storage set error:', e)
    }
  }

  function clear() {
    localStorage.removeItem(fullKey)
  }

  function has(): boolean {
    return localStorage.getItem(fullKey) !== null
  }

  return { get, set, clear, has }
}
