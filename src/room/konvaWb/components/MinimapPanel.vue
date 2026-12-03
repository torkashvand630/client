<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useColorMode } from '@vueuse/core'
import { useWhiteboard } from '../composables/useWhiteboard'
import { getElementBounds } from '../utils/geometry'
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-vue-next'

const props = defineProps<{
  stageWidth: number
  stageHeight: number
  showMinimap: boolean
}>()

const emit = defineEmits<{
  (e: 'zoom-in'): void
  (e: 'zoom-out'): void
  (e: 'reset-zoom'): void
  (e: 'fit-screen'): void
}>()

const { sortedElements, viewport, activePeers, selectedIds, syncViewport } = useWhiteboard()
const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

const MINIMAP_W = 196
const MINIMAP_H = 132

const minimapCanvasRef = ref<HTMLCanvasElement | null>(null)
const isDraggingViewport = ref(false)

// Current camera rectangle in world coordinates
const cameraWorldRect = computed(() => {
  const scale = viewport.value.scale || 1
  return {
    x: -viewport.value.x / scale,
    y: -viewport.value.y / scale,
    width: props.stageWidth / scale,
    height: props.stageHeight / scale
  }
})

// Compute encompassing world bounds across all elements + current camera rect
const minimapWorldBounds = computed(() => {
  const cam = cameraWorldRect.value
  let minX = cam.x
  let minY = cam.y
  let maxX = cam.x + cam.width
  let maxY = cam.y + cam.height

  for (const el of sortedElements.value) {
    const b = getElementBounds(el)
    if (b.x < minX) minX = b.x
    if (b.y < minY) minY = b.y
    if (b.x + b.width > maxX) maxX = b.x + b.width
    if (b.y + b.height > maxY) maxY = b.y + b.height
  }

  const padX = Math.max(160, (maxX - minX) * 0.14)
  const padY = Math.max(120, (maxY - minY) * 0.14)
  minX -= padX
  minY -= padY
  maxX += padX
  maxY += padY

  const totalW = Math.max(400, maxX - minX)
  const totalH = Math.max(280, maxY - minY)
  const fitScale = Math.min(MINIMAP_W / totalW, MINIMAP_H / totalH)

  const offsetX = (MINIMAP_W - totalW * fitScale) / 2
  const offsetY = (MINIMAP_H - totalH * fitScale) / 2

  return {
    minX,
    minY,
    totalW,
    totalH,
    fitScale,
    offsetX,
    offsetY
  }
})

// Viewport indicator rectangle inside minimap pixel space
const viewportBoxRect = computed(() => {
  const cam = cameraWorldRect.value
  const mb = minimapWorldBounds.value
  const rawX = mb.offsetX + (cam.x - mb.minX) * mb.fitScale
  const rawY = mb.offsetY + (cam.y - mb.minY) * mb.fitScale
  const rawW = Math.max(14, cam.width * mb.fitScale)
  const rawH = Math.max(10, cam.height * mb.fitScale)
  return {
    x: rawX,
    y: rawY,
    width: rawW,
    height: rawH
  }
})

function drawMinimap() {
  const canvas = minimapCanvasRef.value
  if (!canvas || !props.showMinimap) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = window.devicePixelRatio || 1
  if (canvas.width !== MINIMAP_W * dpr || canvas.height !== MINIMAP_H * dpr) {
    canvas.width = MINIMAP_W * dpr
    canvas.height = MINIMAP_H * dpr
  }
  ctx.save()
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, MINIMAP_W, MINIMAP_H)

  const mb = minimapWorldBounds.value
  const selSet = new Set(selectedIds.value)

  for (const el of sortedElements.value) {
    const b = getElementBounds(el)
    const mx = mb.offsetX + (b.x - mb.minX) * mb.fitScale
    const my = mb.offsetY + (b.y - mb.minY) * mb.fitScale
    const mw = Math.max(2.5, b.width * mb.fitScale)
    const mh = Math.max(2.5, b.height * mb.fitScale)

    ctx.save()
    ctx.globalAlpha = Math.max(0.35, el.opacity ?? 1)
    const rawStroke = el.stroke && el.stroke !== 'transparent' ? el.stroke : ''
    const stroke = selSet.has(el.id) ? '#4f46e5' : rawStroke || '#64748b'
    const fill = el.fill && el.fill !== 'transparent' ? el.fill : stroke

    if (el.type === 'ellipse') {
      ctx.beginPath()
      ctx.ellipse(mx + mw / 2, my + mh / 2, mw / 2, mh / 2, 0, 0, Math.PI * 2)
      ctx.fillStyle = fill
      ctx.fill()
      ctx.strokeStyle = stroke
      ctx.lineWidth = 1
      ctx.stroke()
    } else if (el.type === 'diamond') {
      ctx.beginPath()
      ctx.moveTo(mx + mw / 2, my)
      ctx.lineTo(mx + mw, my + mh / 2)
      ctx.lineTo(mx + mw / 2, my + mh)
      ctx.lineTo(mx, my + mh / 2)
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
      ctx.strokeStyle = stroke
      ctx.lineWidth = 1
      ctx.stroke()
    } else if (el.type === 'triangle') {
      ctx.beginPath()
      ctx.moveTo(mx + mw / 2, my)
      ctx.lineTo(mx + mw, my + mh)
      ctx.lineTo(mx, my + mh)
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
      ctx.strokeStyle = stroke
      ctx.lineWidth = 1
      ctx.stroke()
    } else if (
      el.type === 'pen' ||
      el.type === 'brush' ||
      el.type === 'smart-connector' ||
      el.type === 'line'
    ) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = Math.max(1.4, (el.strokeWidth || 2) * mb.fitScale)
      ctx.beginPath()
      const pts = el.points
      for (let i = 0; i < pts.length; i += 2) {
        const px = mb.offsetX + (el.x + pts[i] * (el.scaleX || 1) - mb.minX) * mb.fitScale
        const py = mb.offsetY + (el.y + pts[i + 1] * (el.scaleY || 1) - mb.minY) * mb.fitScale
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
    } else if (el.type === 'card') {
      ctx.fillStyle = fill
      ctx.fillRect(mx, my, mw, mh)
      ctx.strokeStyle = stroke
      ctx.lineWidth = 1
      ctx.strokeRect(mx, my, mw, mh)
      const headerLineY = my + Math.min(mh * 0.35, 5)
      ctx.beginPath()
      ctx.moveTo(mx + 1, headerLineY)
      ctx.lineTo(mx + mw - 1, headerLineY)
      ctx.stroke()
    } else {
      ctx.fillStyle = el.type === 'text' ? (isDark.value ? '#cbd5e1' : '#475569') : fill
      ctx.fillRect(mx, my, mw, el.type === 'text' ? Math.max(2, mh * 0.5) : mh)
      if (el.type !== 'text') {
        ctx.strokeStyle = stroke
        ctx.lineWidth = 1
        ctx.strokeRect(mx, my, mw, mh)
      }
    }
    ctx.restore()
  }

  // Draw live peer viewports and cursor dots on minimap
  for (const peer of activePeers.value) {
    if (peer.viewportCenter && peer.viewport) {
      const peerScale = peer.viewport.scale || 1
      const peerWorldW = props.stageWidth / peerScale
      const peerWorldH = props.stageHeight / peerScale
      const peerLeft = peer.viewportCenter.x - peerWorldW / 2
      const peerTop = peer.viewportCenter.y - peerWorldH / 2
      const rx = mb.offsetX + (peerLeft - mb.minX) * mb.fitScale
      const ry = mb.offsetY + (peerTop - mb.minY) * mb.fitScale
      const rw = Math.max(8, peerWorldW * mb.fitScale)
      const rh = Math.max(6, peerWorldH * mb.fitScale)

      ctx.save()
      ctx.strokeStyle = peer.color
      ctx.lineWidth = 1.25
      ctx.setLineDash([3, 2])
      ctx.globalAlpha = 0.75
      ctx.strokeRect(rx, ry, rw, rh)
      ctx.restore()
    }

    if (peer.cursorX === null || peer.cursorY === null) continue
    const px = mb.offsetX + (peer.cursorX - mb.minX) * mb.fitScale
    const py = mb.offsetY + (peer.cursorY - mb.minY) * mb.fitScale
    ctx.beginPath()
    ctx.arc(px, py, 3.5, 0, Math.PI * 2)
    ctx.fillStyle = peer.color
    ctx.fill()
  }

  ctx.restore()
}

// Pan main viewport by clicking or dragging the minimap viewport box
let frozenBoundsDuringDrag: typeof minimapWorldBounds.value | null = null

function panViewportToMinimapPoint(clientX: number, clientY: number, el: HTMLElement) {
  const rect = el.getBoundingClientRect()
  const localX = clientX - rect.left
  const localY = clientY - rect.top
  const mb = frozenBoundsDuringDrag ?? minimapWorldBounds.value

  const targetWorldCenterX = mb.minX + (localX - mb.offsetX) / mb.fitScale
  const targetWorldCenterY = mb.minY + (localY - mb.offsetY) / mb.fitScale

  const scale = viewport.value.scale
  viewport.value = {
    scale,
    x: props.stageWidth / 2 - targetWorldCenterX * scale,
    y: props.stageHeight / 2 - targetWorldCenterY * scale
  }
}

function onMinimapPointerDown(e: PointerEvent) {
  const target = e.currentTarget as HTMLElement
  target.setPointerCapture(e.pointerId)
  isDraggingViewport.value = true
  // Freeze world bounds scale while dragging so dragging feels 1:1 and jitter-free
  frozenBoundsDuringDrag = { ...minimapWorldBounds.value }
  panViewportToMinimapPoint(e.clientX, e.clientY, target)
}

function onMinimapPointerMove(e: PointerEvent) {
  if (!isDraggingViewport.value) return
  const target = e.currentTarget as HTMLElement
  panViewportToMinimapPoint(e.clientX, e.clientY, target)
}

function onMinimapPointerUp(e: PointerEvent) {
  if (!isDraggingViewport.value) return
  const target = e.currentTarget as HTMLElement
  if (target.hasPointerCapture(e.pointerId)) {
    target.releasePointerCapture(e.pointerId)
  }
  isDraggingViewport.value = false
  frozenBoundsDuringDrag = null
}

watch(
  [sortedElements, viewport, activePeers, selectedIds, isDark, () => props.showMinimap],
  () => {
    requestAnimationFrame(drawMinimap)
  },
  { deep: true }
)

onMounted(() => {
  drawMinimap()
})
</script>

<template>
  <section
    id="minimap-and-zoom-panel"
    aria-label="Minimap and Zoom Controls"
    class="pointer-events-none fixed bottom-20 right-3 z-20  flex-col items-end gap-2 sm:flex md:bottom-4 md:z-30"
  >
    <!-- Draggable Minimap Card (hidden on extra-small screens to keep canvas & compactPropertyPanel clear) -->
    <div
      v-if="props.showMinimap"
      id="whiteboard-minimap"
      class="pointer-events-auto relative  overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-xl backdrop-blur-md select-none touch-none sm:block dark:border-slate-800/90 dark:bg-slate-900/95"
      :style="{ width: `${MINIMAP_W}px`, height: `${MINIMAP_H}px` }"
      @pointerdown="onMinimapPointerDown"
      @pointermove="onMinimapPointerMove"
      @pointerup="onMinimapPointerUp"
      @pointercancel="onMinimapPointerUp"
    >
      <canvas
        ref="minimapCanvasRef"
        class="block h-full w-full"
        :style="{ width: `${MINIMAP_W}px`, height: `${MINIMAP_H}px` }"
      />

      <!-- Draggable Viewport Box -->
      <div
        id="minimap-viewport-box"
        class="absolute rounded border-2 shadow-xs transition-colors"
        :class="[
          syncViewport
            ? 'border-emerald-500 bg-emerald-500/15'
            : 'border-indigo-500 bg-indigo-500/15',
          isDraggingViewport ? 'cursor-grabbing opacity-90' : 'cursor-grab'
        ]"
        :style="{
          left: `${viewportBoxRect.x}px`,
          top: `${viewportBoxRect.y}px`,
          width: `${viewportBoxRect.width}px`,
          height: `${viewportBoxRect.height}px`
        }"
      />

      <span
        class="pointer-events-none absolute bottom-1.5 left-2 rounded bg-slate-900/55 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs"
      >
        {{ syncViewport ? 'Minimap · Synced' : 'Minimap' }}
      </span>
    </div>

    <!-- Zoom Pill Bar -->
    <div
      class="pointer-events-auto flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white/95 p-1 shadow-lg backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/95"
    >
      <UTooltip text="Zoom Out (-)">
        <UButton
          id="zoom-out-btn"
          color="neutral"
          variant="ghost"
          size="xs"
          square
          aria-label="Zoom Out"
          @click="emit('zoom-out')"
        >
          <ZoomOut class="size-3.5" />
        </UButton>
      </UTooltip>

      <UTooltip text="Reset Zoom to 100% (Ctrl+0)">
        <button
          id="zoom-percent-btn"
          type="button"
          class="min-w-[52px] rounded px-1.5 py-1 text-center text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          @click="emit('reset-zoom')"
        >
          {{ Math.round(viewport.scale * 100) }}%
        </button>
      </UTooltip>

      <UTooltip text="Zoom In (+)">
        <UButton
          id="zoom-in-btn"
          color="neutral"
          variant="ghost"
          size="xs"
          square
          aria-label="Zoom In"
          @click="emit('zoom-in')"
        >
          <ZoomIn class="size-3.5" />
        </UButton>
      </UTooltip>

      <div class="h-4 w-px bg-slate-200 dark:bg-slate-800" />

      <UTooltip text="Fit All Elements to Screen (Shift+1)">
        <UButton
          id="fit-screen-btn"
          color="neutral"
          variant="ghost"
          size="xs"
          square
          aria-label="Fit to Screen"
          @click="emit('fit-screen')"
        >
          <Maximize2 class="size-3.5" />
        </UButton>
      </UTooltip>
    </div>
  </section>
</template>
