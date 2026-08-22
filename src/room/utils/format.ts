import {useLocalStorage} from "@vueuse/core";
import {useLocalStore} from "@/stores/localStore.ts";

/** hh:mm:ss / mm:ss elapsed clock */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => n.toString().padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

/** 14:05 local clock time */
export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}
export function formatTime2(ts: bigint , ): string {
  const localStore = useLocalStore();

  const myNumber = Number(ts);

  var d = new Date(0);
  d.setUTCSeconds(myNumber);
  if (localStore.current.name == 'fa') return d.toLocaleDateString('fa-IR-u-nu-latn') + ' ' + d.getHours() + ':' + d.getMinutes();
  //if (localName == 'ar') return d.toLocaleDateString('ar-EG-u-nu-latn') + ' ' + d.getHours() + ':' + d.getMinutes();
  return d.toLocaleDateString('EN-u-nu-latn') + ' ' + d.getHours() + ':' + d.getMinutes();
  //return  d.toLocaleDateString('fa-IR-u-nu-latn', { hour: '2-digit', minute: '2-digit' })
}
export function formatDateTime(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

/** "just now" / "3m ago" / "2h ago" */
export function formatRelative(ts: number, now = Date.now()): string {
  const diff = Math.max(0, now - ts)
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

const PALETTE = [
  '#0ea5e9', '#6366f1', '#a855f7', '#ec4899', '#f97316',
  '#22c55e', '#14b8a6', '#eab308', '#ef4444', '#8b5cf6'
]

/** Deterministic avatar colour from a string seed. */
export function colorFor(seed: string): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 100000
  return PALETTE[h % PALETTE.length]!
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase()
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
export const debounce = <T extends unknown[]>(
    callback: (...args: T) => void,
    delay: number,
) => {
  let timeoutTimer: ReturnType<typeof setTimeout>;

  return (...args: T) => {
    clearTimeout(timeoutTimer);

    timeoutTimer = setTimeout(() => {
      callback(...args);
    }, delay);
  };
};