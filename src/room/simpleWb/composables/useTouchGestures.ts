import { Point } from 'fabric'
import { onBeforeUnmount, onMounted } from 'vue'
import type { Whiteboard } from '@/room/simpleWb/core/whiteboard'

interface TouchState {
  /** Midpoint between the two fingers, in viewport pixels. */
  center: { x: number; y: number }
  /** Distance between the two fingers. */
  distance: number
}

function stateFrom(touches: TouchList): TouchState {
  const [a, b] = [touches[0], touches[1]]
  return {
    center: { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 },
    distance: Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY)
  }
}

/**
 * Two-finger pinch-zoom and pan for touch devices.
 *
 * Fabric handles single-touch as a mouse gesture (so drawing/selecting already
 * work), but it has no multi-touch viewport handling. We intercept two-finger
 * gestures at the container level in the capture phase and stop them from
 * reaching fabric, which would otherwise interpret the second finger as a new
 * drag and produce a stray stroke.
 */
export function useTouchGestures(
  getContainer: () => HTMLElement | null,
  getBoard: () => Whiteboard | null
) {
  let gesture: TouchState | null = null
  /** True once we've taken over, so we keep swallowing events until lift-off. */
  let owning = false

  function rectPoint(el: HTMLElement, x: number, y: number): Point {
    const rect = el.getBoundingClientRect()
    return new Point(x - rect.left, y - rect.top)
  }

  function onTouchStart(e: TouchEvent): void {
    if (e.touches.length < 2) return
    const board = getBoard()
    if (!board) return
    gesture = stateFrom(e.touches)
    owning = true
    // Cancel anything fabric started with the first finger (e.g. a stroke).
    board.abortGesture()
    e.preventDefault()
    e.stopPropagation()
  }

  function onTouchMove(e: TouchEvent): void {
    if (!owning || e.touches.length < 2 || !gesture) return
    const board = getBoard()
    const el = getContainer()
    if (!board || !el) return

    e.preventDefault()
    e.stopPropagation()

    const next = stateFrom(e.touches)

    // Zoom around the gesture midpoint, then pan by how much that point moved,
    // which together give the "content sticks to your fingers" feel.
    if (gesture.distance > 0 && next.distance > 0) {
      const scale = next.distance / gesture.distance
      if (Math.abs(scale - 1) > 0.002) {
        const anchor = rectPoint(el, next.center.x, next.center.y)
        board.zoomToPoint(anchor, board.zoom * scale, false)
      }
    }
    const dx = next.center.x - gesture.center.x
    const dy = next.center.y - gesture.center.y
    if (dx || dy) board.panBy(dx, dy)

    gesture = next
  }

  function onTouchEnd(e: TouchEvent): void {
    if (!owning) return
    if (e.touches.length >= 2) {
      gesture = stateFrom(e.touches)
      return
    }
    // Keep swallowing until every finger is up, otherwise the remaining finger
    // becomes a new fabric drag from a jumped position.
    e.preventDefault()
    e.stopPropagation()
    gesture = null
    if (e.touches.length === 0) owning = false
  }

  onMounted(() => {
    const el = getContainer()
    if (!el) return
    // Capture phase + non-passive so preventDefault actually suppresses fabric
    // and the browser's native pinch-zoom.
    const opts = { capture: true, passive: false } as const
    el.addEventListener('touchstart', onTouchStart, opts)
    el.addEventListener('touchmove', onTouchMove, opts)
    el.addEventListener('touchend', onTouchEnd, opts)
    el.addEventListener('touchcancel', onTouchEnd, opts)
  })

  onBeforeUnmount(() => {
    const el = getContainer()
    if (!el) return
    const opts = { capture: true } as const
    el.removeEventListener('touchstart', onTouchStart, opts)
    el.removeEventListener('touchmove', onTouchMove, opts)
    el.removeEventListener('touchend', onTouchEnd, opts)
    el.removeEventListener('touchcancel', onTouchEnd, opts)
  })
}
