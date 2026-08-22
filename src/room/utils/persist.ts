import { watch } from 'vue'
import { saveState } from './storage.ts'

/**
 * Debounced snapshot persistence for a store slice.
 * Called from inside a store setup so the watcher lives in the store scope.
 */
export function persist<T>(key: string, snapshot: () => T, delay = 250): void {
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(
    snapshot,
    value => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => saveState(key, value), delay)
    },
    { deep: true }
  )
}
