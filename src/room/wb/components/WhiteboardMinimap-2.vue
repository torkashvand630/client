<template>
  <aside
    id="whiteboard-minimap"
    aria-label="Canvas Minimap and Zoom Controls"
    class="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2 pointer-events-auto"
    @mousedown.stop
    @touchstart.stop
  >
    <!-- Collapsible Minimap Card -->
    <div
      v-if="expanded"
      class="rounded-2xl border backdrop-blur-xl shadow-xl overflow-hidden transition-colors"
      :class="[
        isDarkMode
          ? 'bg-slate-900/92 border-slate-700/80 shadow-black/45'
          : 'bg-white/95 border-slate-200/90 shadow-slate-900/12'
      ]"
    >
      <div
        class="flex items-center justify-between px-2.5 py-1 border-b text-[10px] font-semibold uppercase tracking-wider"
        :class="isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'"
      >
        <span class="flex items-center gap-1">
          <MapIcon class="w-3 h-3 text-indigo-500" />
          Minimap
        </span>
        <div class="flex items-center gap-1.5">
<!--          <button
            id="btn-minimap-header-fit"
            type="button"
            class="hover:text-indigo-500 transition-colors"
            title="Fit All Elements to Screen"
            @click="store.fitAllToScreen()"
          >
            <Maximize2 class="w-3 h-3" />
          </button>-->
          <button
            type="button"
            class="hover:text-indigo-500 transition-colors"
            title="Minimize Minimap"
            @click="expanded = false"
          >
            <Minimize2 class="w-3 h-3" />
          </button>
        </div>
      </div>

      <!-- Interactive Minimap Canvas -->
      <div
        ref="mapWrapRef"
        class="relative cursor-grab active:cursor-grabbing touch-none"
        :style="{ width: `${MAP_W}px`, height: `${MAP_H}px` }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <canvas
          ref="canvasRef"
          :width="MAP_W * 2"
          :height="MAP_H * 2"
          class="w-full h-full block"
        />

        <!-- Draggable Viewport Box Indicator (DOM overlay for crisp border + drag feedback) -->
        <div
          id="minimap-viewport-box"
          class="absolute border-2 border-indigo-500 bg-indigo-500/12 rounded-[3px] pointer-events-none shadow-sm"
          :style="viewportBoxStyle"
        />
      </div>
    </div>

    <!-- Bottom Zoom Pill & Minimap Toggle -->
    <div
      class="flex items-center gap-1 px-2 py-1 rounded-xl border backdrop-blur-xl shadow-lg"
      :class="[
        isDarkMode
          ? 'bg-slate-900/92 border-slate-700/80 text-slate-200'
          : 'bg-white/95 border-slate-200/90 text-slate-700'
      ]"
    >
      <UTooltip text="Zoom Out">
        <UButton
          id="btn-zoom-out"
          size="xs"
          color="neutral"
          variant="ghost"
          square
          @click="store.zoomBy(1 / 1.2)"
        >
          <ZoomOut class="w-3.5 h-3.5" />
        </UButton>
      </UTooltip>

      <UTooltip text="Click to Reset Zoom to 100%">
        <button
          id="btn-zoom-reset"
          type="button"
          class="px-1.5 py-0.5 text-xs font-mono font-semibold rounded hover:bg-slate-100 dark:hover:bg-slate-800 min-w-[48px] text-center"
          @click="store.resetViewport()"
        >
          {{ Math.round(store.viewport.scale * 100) }}%
        </button>
      </UTooltip>

      <UTooltip text="Zoom In">
        <UButton
          id="btn-zoom-in"
          size="xs"
          color="neutral"
          variant="ghost"
          square
          @click="store.zoomBy(1.2)"
        >
          <ZoomIn class="w-3.5 h-3.5" />
        </UButton>
      </UTooltip>

      <div class="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-0.5" />

      <UTooltip text="Fit All Elements to Screen">
        <UButton
          id="btn-fit-screen"
          size="xs"
          color="neutral"
          variant="ghost"
          square
          @click="store.fitAllToScreen()"
        >
          <Maximize2 class="w-3.5 h-3.5" />
        </UButton>
      </UTooltip>

      <UTooltip :text="expanded ? 'Hide Minimap' : 'Show Minimap'">
        <UButton
          id="btn-toggle-minimap"
          size="xs"
          :color="expanded ? 'primary' : 'neutral'"
          :variant="expanded ? 'soft' : 'ghost'"
          square
          @click="expanded = !expanded"
        >
          <MapIcon class="w-3.5 h-3.5" />
        </UButton>
      </UTooltip>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Map as MapIcon, Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-vue-next'
import { useWhiteboardStore } from '../stores/whiteboard'
import { getConnectorPoints, getObjectWorldBounds } from '../utils/geometry'
import {useUiLayout} from "src/stores/useUiLayout";

const {  isDarkMode} = useUiLayout();
const store = useWhiteboardStore()

const MAP_W = 196
const MAP_H = 132
const MINIMAP_THROTTLE_MS = 100 // ~10fps throttled + trailing debounce so multi-drag stays buttery 60fps

const expanded = ref(true)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const mapWrapRef = ref<HTMLDivElement | null>(null)

let isDraggingViewport = false

// Cached projection updated inside throttled drawMinimap() rather than recomputed on every 60fps object mutation!
interface MinimapProjection {
  minX: number
  minY: number
  scale: number
  offsetX: number
  offsetY: number
}

const activeProjection = ref<MinimapProjection>({
  minX: -200,
  minY: -150,
  scale: 0.1,
  offsetX: 0,
  offsetY: 0
})

// Current visible viewport in world coordinates (cheap O(1) math for crisp viewport box tracking)
const visibleWorldRect = computed(() => {
  const s = store.viewport.scale
  return {
    x: -store.viewport.x / s,
    y: -store.viewport.y / s,
    width: store.stageSize.width / s,
    height: store.stageSize.height / s
  }
})

function computeProjection(): MinimapProjection {
  const vw = visibleWorldRect.value
  let minX = vw.x
  let minY = vw.y
  let maxX = vw.x + vw.width
  let maxY = vw.y + vw.height

  for (const obj of store.objects) {
    const b = getObjectWorldBounds(obj, store.objectsMap)
    if (b.x < minX) minX = b.x
    if (b.y < minY) minY = b.y
    if (b.x + b.width > maxX) maxX = b.x + b.width
    if (b.y + b.height > maxY) maxY = b.y + b.height
  }

  const padX = Math.max(220, (maxX - minX) * 0.14)
  const padY = Math.max(160, (maxY - minY) * 0.14)
  minX -= padX
  minY -= padY
  maxX += padX
  maxY += padY

  const spanW = Math.max(1, maxX - minX)
  const spanH = Math.max(1, maxY - minY)
  const scale = Math.min(MAP_W / spanW, MAP_H / spanH)

  const offsetX = (MAP_W - spanW * scale) / 2
  const offsetY = (MAP_H - spanH * scale) / 2

  return {
    minX,
    minY,
    scale,
    offsetX,
    offsetY
  }
}

const viewportBoxStyle = computed(() => {
  const proj = activeProjection.value
  const vw = visibleWorldRect.value
  const left = proj.offsetX + (vw.x - proj.minX) * proj.scale
  const top = proj.offsetY + (vw.y - proj.minY) * proj.scale
  const width = Math.max(10, vw.width * proj.scale)
  const height = Math.max(8, vw.height * proj.scale)

  return {
    left: `${Math.max(0, Math.min(MAP_W - 6, left))}px`,
    top: `${Math.max(0, Math.min(MAP_H - 6, top))}px`,
    width: `${Math.min(MAP_W, width)}px`,
    height: `${Math.min(MAP_H, height)}px`
  }
})

let lastDrawTime = 0
let throttleTimer: number | null = null
let rafId: number | null = null

function scheduleMinimapDraw(immediate = false) {
  if (!expanded.value) return

  if (immediate) {
    if (throttleTimer !== null) {
      clearTimeout(throttleTimer)
      throttleTimer = null
    }
    queueCanvasFrame()
    return
  }

  const now = performance.now()
  const elapsed = now - lastDrawTime

  if (elapsed >= MINIMAP_THROTTLE_MS) {
    if (throttleTimer !== null) {
      clearTimeout(throttleTimer)
      throttleTimer = null
    }
    queueCanvasFrame()
  } else if (throttleTimer === null) {
    // Trailing debounce/throttle guarantees the final resting position always renders crisply
    throttleTimer = window.setTimeout(() => {
      throttleTimer = null
      queueCanvasFrame()
    }, Math.max(16, MINIMAP_THROTTLE_MS - elapsed))
  }
}

function queueCanvasFrame() {
  if (rafId !== null) return
  rafId = requestAnimationFrame(() => {
    rafId = null
    lastDrawTime = performance.now()
    drawMinimap()
  })
}

function drawMinimap() {
  const canvas = canvasRef.value
  if (!canvas || !expanded.value) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const proj = lockedProj || computeProjection()
  activeProjection.value = proj

  const dpr = 2
  ctx.clearRect(0, 0, MAP_W * dpr, MAP_H * dpr)
  ctx.save()
  ctx.scale(dpr, dpr)

  // Subtle background
  ctx.fillStyle = isDarkMode ? '#0f172a' : '#f8fafc'
  ctx.fillRect(0, 0, MAP_W, MAP_H)

  const toMapX = (wx: number) => proj.offsetX + (wx - proj.minX) * proj.scale
  const toMapY = (wy: number) => proj.offsetY + (wy - proj.minY) * proj.scale

  for (const obj of store.sortedObjects) {
    ctx.save()
    ctx.globalAlpha = Math.max(0.35, obj.opacity ?? 1)

    if (obj.type === 'connector') {
      const pts = getConnectorPoints(obj, store.objectsMap)
      if (pts.length >= 4) {
        ctx.beginPath()
        ctx.moveTo(toMapX(pts[0]), toMapY(pts[1]))
        for (let i = 2; i < pts.length; i += 2) {
          ctx.lineTo(toMapX(pts[i]), toMapY(pts[i + 1]))
        }
        ctx.strokeStyle = obj.stroke || '#6366f1'
        ctx.lineWidth = 1.25
        ctx.stroke()
      }
    } else if (obj.type === 'pen' || obj.type === 'brush' || obj.type === 'line') {
      const pts = obj.points
      if (pts && pts.length >= 4) {
        // Decimate dense freehand strokes on the tiny minimap for extra speed
        const stride = pts.length > 80 ? 4 : 2
        ctx.beginPath()
        ctx.moveTo(toMapX(obj.x + pts[0]), toMapY(obj.y + pts[1]))
        for (let i = stride; i < pts.length; i += stride) {
          ctx.lineTo(toMapX(obj.x + pts[i]), toMapY(obj.y + pts[i + 1]))
        }
        ctx.strokeStyle = obj.stroke || '#6366f1'
        ctx.lineWidth = obj.type === 'brush' ? 2.2 : 1.2
        ctx.stroke()
      }
    } else {
      const b = getObjectWorldBounds(obj, store.objectsMap)
      const rx = toMapX(b.x)
      const ry = toMapY(b.y)
      const rw = Math.max(2.5, b.width * proj.scale)
      const rh = Math.max(2.5, b.height * proj.scale)

      ctx.fillStyle =
        obj.fill && obj.fill !== 'transparent'
          ? obj.fill
          : isDarkMode
            ? '#334155'
            : '#cbd5e1'
      ctx.strokeStyle = obj.stroke && obj.stroke !== 'transparent' ? obj.stroke : '#6366f1'
      ctx.lineWidth = 1

      if (obj.type === 'ellipse') {
        ctx.beginPath()
        ctx.ellipse(rx + rw / 2, ry + rh / 2, rw / 2, rh / 2, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      } else {
        ctx.fillRect(rx, ry, rw, rh)
        if (obj.type === 'card') {
          ctx.fillStyle = obj.headerFill || '#4f46e5'
          ctx.fillRect(rx, ry, rw, Math.max(1.8, rh * 0.28))
        }
        ctx.strokeRect(rx, ry, rw, rh)
      }
    }
    ctx.restore()
  }

  // Draw remote peer cursor dots on minimap
  for (const cur of Object.values(store.remoteCursors)) {
    ctx.beginPath()
    ctx.arc(toMapX(cur.x), toMapY(cur.y), 3, 0, Math.PI * 2)
    ctx.fillStyle = cur.color
    ctx.fill()
  }

  ctx.restore()
}

// Snapshot projection while dragging the viewport box so dragging doesn't jitter bounds mid-drag
let lockedProj: MinimapProjection | null = null

function jumpViewportToMinimapEvent(e: PointerEvent) {
  const wrap = mapWrapRef.value
  if (!wrap) return
  const rect = wrap.getBoundingClientRect()
  const mx = e.clientX - rect.left
  const my = e.clientY - rect.top
  const proj = lockedProj || activeProjection.value

  const targetWorldCenterX = (mx - proj.offsetX) / proj.scale + proj.minX
  const targetWorldCenterY = (my - proj.offsetY) / proj.scale + proj.minY

  const s = store.viewport.scale
  const nextX = store.stageSize.width / 2 - targetWorldCenterX * s
  const nextY = store.stageSize.height / 2 - targetWorldCenterY * s

  store.setViewport({
    x: nextX,
    y: nextY,
    scale: s
  })
}

function onPointerDown(e: PointerEvent) {
  isDraggingViewport = true
  lockedProj = { ...computeProjection() }
  activeProjection.value = lockedProj
  ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
  jumpViewportToMinimapEvent(e)
}

function onPointerMove(e: PointerEvent) {
  if (!isDraggingViewport) return
  jumpViewportToMinimapEvent(e)
}

function onPointerUp(e: PointerEvent) {
  if (!isDraggingViewport) return
  isDraggingViewport = false
  lockedProj = null
  scheduleMinimapDraw(true)
  try {
    ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  } catch {
    // ignore
  }
}

// Shallow watch on high-frequency board/viewport changes (NO expensive deep: true traversal!)
watch(
  () => [store.objects, store.objects.length, store.viewport, store.stageSize],
  () => {
    scheduleMinimapDraw(false)
  }
)

// Throttled watch on remote cursors dictionary updates
watch(
  () => Object.values(store.remoteCursors).map((c) => `${c.userId}:${Math.round(c.x)}:${Math.round(c.y)}`).join('|'),
  () => {
    scheduleMinimapDraw(false)
  }
)

// Immediate redraw when theme toggles or minimap expands
watch(
  () => [isDarkMode, expanded.value],
  () => {
    scheduleMinimapDraw(true)
  }
)

onMounted(() => {
  scheduleMinimapDraw(true)
})

onBeforeUnmount(() => {
  if (throttleTimer !== null) clearTimeout(throttleTimer)
  if (rafId !== null) cancelAnimationFrame(rafId)
})
</script>
