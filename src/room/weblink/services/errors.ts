/**
 * Global unhandled-rejection reporter. Many pod actions are invoked from
 * dropdown menus as fire-and-forget promises; if the server rejects them
 * (e.g. a participant trying a host-only action) we still want feedback.
 */
type ToastFn = (opts: { title: string; description?: string; color?: string; icon?: string }) => void

let toastFn: ToastFn | null = null

/** Called once from a component context where `useToast()` is available. */
export function registerToast(fn: ToastFn) {
  toastFn = fn
}

function describe(reason: unknown): string {
  if (reason && typeof reason === 'object') {
    const r = reason as { message?: string; error?: { message?: string; code?: number } }
    if (r.error?.message) return r.error.code === 103 ? 'You do not have permission to do that' : r.error.message
    if (r.message) return r.message
  }
  return String(reason)
}

export function installRpcErrorReporter() {
  if (typeof window === 'undefined') return
  window.addEventListener('unhandledrejection', (ev) => {
    const msg = describe(ev.reason)
    console.warn('[rpc]', msg, ev.reason)
    if (toastFn) {
      ev.preventDefault()
      toastFn({ title: msg, color: 'error', icon: 'i-lucide-alert-triangle' })
    }
  })
}
