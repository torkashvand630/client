const NS = 'connectroom.v1'

const memory = new Map<string, string>()

function available(): boolean {
  try {
    const k = `${NS}.probe`
    window.localStorage.setItem(k, '1')
    window.localStorage.removeItem(k)
    return true
  } catch {
    return false
  }
}

const hasLS = typeof window !== 'undefined' && available()

/** Read a namespaced JSON value, falling back to `fallback` on any problem. */
export function loadState<T>(key: string, fallback: T): T {
  try {
    const raw = hasLS ? window.localStorage.getItem(`${NS}.${key}`) : memory.get(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/** Persist a namespaced JSON value. Never throws (quota / private mode safe). */
export function saveState(key: string, value: unknown): void {
  try {
    const raw = JSON.stringify(value)
    if (hasLS) window.localStorage.setItem(`${NS}.${key}`, raw)
    else memory.set(key, raw)
  } catch {
    /* ignore */
  }
}

export function clearState(key?: string): void {
  try {
    if (!hasLS) {
      key ? memory.delete(key) : memory.clear()
      return
    }
    if (key) {
      window.localStorage.removeItem(`${NS}.${key}`)
      return
    }
    Object.keys(window.localStorage)
      .filter(k => k.startsWith(`${NS}.`))
      .forEach(k => window.localStorage.removeItem(k))
  } catch {
    /* ignore */
  }
}
