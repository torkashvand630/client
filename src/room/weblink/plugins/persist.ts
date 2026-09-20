import type { PiniaPluginContext } from 'pinia'

/**
 * Tiny localStorage persistence plugin.
 * Stores opt-in with `persist: true`; `persistPaths` limits which top-level
 * state keys are saved (pod data now lives on the server, so stores only
 * persist UI preferences such as layout, sort order or display name).
 */
declare module 'pinia' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  export interface DefineStoreOptionsBase<S, Store> {
    persist?: boolean
    persistPaths?: string[]
  }
}

const PREFIX = 'meetpods:'

export function persistPlugin({ store, options }: PiniaPluginContext) {
  if (!options.persist) return
  if (typeof window === 'undefined' || !window.localStorage) return

  const key = `${PREFIX}${store.$id}`
  const paths = options.persistPaths

  const pick = (state: Record<string, unknown>) => {
    if (!paths) return state
    const out: Record<string, unknown> = {}
    for (const p of paths) if (p in state) out[p] = state[p]
    return out
  }

  try {
    const raw = localStorage.getItem(key)
    if (raw) store.$patch(pick(JSON.parse(raw)))
  } catch (err) {
    console.warn(`[persist] failed to restore "${store.$id}"`, err)
  }

  store.$subscribe(
    (_mutation, state) => {
      try {
        localStorage.setItem(key, JSON.stringify(pick(state as Record<string, unknown>)))
      } catch (err) {
        console.warn(`[persist] failed to save "${store.$id}"`, err)
      }
    },
    { detached: true }
  )
}

/** Wipe every persisted store. */
export function clearPersistedStores() {
  if (typeof window === 'undefined') return
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k))
}
