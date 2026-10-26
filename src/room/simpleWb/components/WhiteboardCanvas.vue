<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { Whiteboard } from '@/room/simpleWb/core/whiteboard'
import type { StyleState } from '@/room/simpleWb/types'
import { useTouchGestures } from '@/room/simpleWb/composables/useTouchGestures'
import { createTransport, resolveConnectionConfig } from '@/room/simpleWb/core/connection'
import simpleWb from "@/room/simpleWb/simpleWb.ts";
import {vResizeObserver} from '@vueuse/components'
import {wbService} from "@/room/simpleWb/wbService.ts";

const props = defineProps<{
  style: StyleState
  theme: 'light' | 'dark'
}>()

const emit = defineEmits<{ ready: [Whiteboard] }>()

const container = ref<HTMLDivElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const board = shallowRef<Whiteboard | null>(null)

let observer: ResizeObserver | null = null

useTouchGestures(
  () => container.value,
  () => board.value
)

/** True once teardown has run, so a slow connect cannot resurrect the board. */
let unmounted = false

onMounted(async () => {
  const el = canvasEl.value
  const host = container.value
  if (!el || !host) return

  const rect = host.getBoundingClientRect()
  el.width = rect.width
  el.height = rect.height

  // Connecting first means the board is built with its final peer id. Creating
  // the board first and swapping transports later would leave every object and
  // history entry already authored under a throwaway id.
  //
  // `createTransport` never rejects — an unreachable server downgrades to
  // BroadcastChannel — so there is no failure path that leaves us without one.
  const r =resolveConnectionConfig()
  console.log(r)
  //r.serverUrl='http://localhost:8080'
  const { transport } = await createTransport(r)
  simpleWb.transport=transport
  if (unmounted) {
    transport.close()
    return
  }

  const instance = new Whiteboard({ el, style: props.style, theme: props.theme, transport })
  simpleWb.wb=instance
  instance.resize(rect.width, rect.height)
  board.value = instance

  // Dev-only handle: lets the browser console (and the e2e suite) inspect the
  // real fabric document instead of guessing from pixels. Stripped in prod.
  if (import.meta.env.DEV) {
    ;(window as unknown as { __board?: Whiteboard }).__board = instance
  }

  emit('ready', instance)

  // Track the container rather than the window: the canvas is laid out by CSS
  // and can change size without a window resize (e.g. mobile URL bar collapse).
  observer = new ResizeObserver((entries) => {
    console.log('resize_0', board.value)
    console.log('resize_1', entries[0])
    const box = entries[0]?.contentRect
    if (!box || !board.value) return
    board.value.resize(box.width, box.height)
  })
  observer.observe(host)
})

onBeforeUnmount(() => {
  unmounted = true
  observer?.disconnect()
  observer = null
  board.value?.dispose()
  board.value = null
})

defineExpose({ board })

function onResizeObserverBox(entries: any) {
  const [entry] = entries
  const {width, height} = entry.contentRect
  console.log("resize wb box ", width, height)
  wbService.onResize()
  //manager.setPanel()
  //rs.getVideoSize
}
</script>

<template>
  <div ref="container" class="canvas-host">
    <!-- The dotted grid is a CSS background so it costs nothing to render and
         stays crisp; fabric only ever draws board content. -->
    <div id="backgroundElm" class="canvas-grid" aria-hidden="true" />
    <canvas v-resize-observer="onResizeObserverBox" ref="canvasEl" class="canvas-surface resizer" style="pointer-events: auto" aria-label="Whiteboard drawing surface" />
    <slot />
  </div>
</template>

<style scoped>
.canvas-host {
  direction: ltr!important;
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  /*background: var(--app-canvas);*/
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.canvas-grid {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle, var(--app-grid) 1px, transparent 1px);
  background-size: 22px 22px;
  opacity: 0.85;
  pointer-events: none;
}

.canvas-surface {
  position: relative;
  display: block;
  touch-action: none;
}
</style>
