<template>
  <canvas
    id="fx-overlay"
    ref="canvasRef"
    class="absolute inset-0 pointer-events-none z-10"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useWhiteboardStore } from '../stores/whiteboard'
import { fx } from '../utils/effects'
import {useUiLayout} from "src/stores/useUiLayout";

const {  isDarkMode} = useUiLayout();
/**
 * Screen-space overlay that renders laser trails and eraser effects.
 * It only runs a requestAnimationFrame loop while something is animating.
 */
const store = useWhiteboardStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)

let raf = 0
let dpr = 1

function resize() {
  const cv = canvasRef.value
  if (!cv) return
  dpr = Math.min(2, window.devicePixelRatio || 1)
  const w = Math.max(1, store.stageSize.width)
  const h = Math.max(1, store.stageSize.height)
  cv.width = Math.round(w * dpr)
  cv.height = Math.round(h * dpr)
  cv.style.width = `${w}px`
  cv.style.height = `${h}px`
  wake()
}

function frame() {
  raf = 0
  const cv = canvasRef.value
  const ctx = cv?.getContext('2d')
  if (!cv || !ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const again = fx.draw(ctx, store.viewport, store.stageSize.width, store.stageSize.height, {
    tool: store.activeTool,
    dark: !!isDarkMode,
    localUserId: store.currentUser.id,
    localColor: store.currentUser.color
  })
  if (again) raf = requestAnimationFrame(frame)
}

function wake() {
  if (!raf) raf = requestAnimationFrame(frame)
}

watch(() => [store.stageSize.width, store.stageSize.height], resize)
watch(() => [store.activeTool, isDarkMode], wake)

onMounted(() => {
  fx.onWake(wake)
  resize()
})

onBeforeUnmount(() => {
  fx.onWake(null)
  if (raf) cancelAnimationFrame(raf)
})
</script>
