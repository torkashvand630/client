<script setup lang="ts">
import { computed } from 'vue'
import type { PeerPresence, ViewportMatrix } from '@/room/simpleWb/types'

const props = defineProps<{
  peers: PeerPresence[]
  /** Current viewport transform, so scene coords can be projected to screen. */
  viewport: ViewportMatrix
  /** Resolves a uid to its scene-space bounding box. */
  boundsOf: (uid: string) => { left: number; top: number; width: number; height: number } | null
}>()

interface Marker {
  id: string
  name: string
  color: string
  x: number
  y: number
}

interface Outline {
  key: string
  color: string
  x: number
  y: number
  width: number
  height: number
}

/** Project a scene point into viewport pixels. */
function project(x: number, y: number): { x: number; y: number } {
  const [a, , , d, e, f] = props.viewport
  return { x: x * a + e, y: y * d + f }
}

const cursors = computed<Marker[]>(() =>
  props.peers
    .filter((p) => p.visible)
    .map((p) => {
      const point = project(p.x, p.y)
      return { id: p.id, name: p.name, color: p.color, x: point.x, y: point.y }
    })
)

/** Outlines of objects other tabs currently have selected. */
const outlines = computed<Outline[]>(() => {
  const zoom = props.viewport[0]
  const result: Outline[] = []
  for (const peer of props.peers) {
    for (const uid of peer.selection) {
      const rect = props.boundsOf(uid)
      if (!rect) continue
      const origin = project(rect.left, rect.top)
      result.push({
        key: `${peer.id}:${uid}`,
        color: peer.color,
        x: origin.x,
        y: origin.y,
        width: rect.width * zoom,
        height: rect.height * zoom
      })
    }
  }
  return result
})
</script>

<template>
  <!-- Purely decorative: never intercept pointer events meant for the canvas. -->
  <div class="presence-layer" aria-hidden="true">
    <div
      v-for="outline in outlines"
      :key="outline.key"
      class="presence-outline"
      :style="{
        transform: `translate3d(${outline.x}px, ${outline.y}px, 0)`,
        width: `${outline.width}px`,
        height: `${outline.height}px`,
        borderColor: outline.color
      }"
    />

    <div
      v-for="cursor in cursors"
      :key="cursor.id"
      class="presence-cursor"
      :style="{ transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)` }"
    >
      <svg class="presence-arrow" viewBox="0 0 12 18" width="12" height="18">
        <path
          d="M1 1 L1 15 L4.6 11.4 L7.2 17 L9.8 15.6 L7.2 10.4 L11 10.4 Z"
          :fill="cursor.color"
          stroke="white"
          stroke-width="1"
          stroke-linejoin="round"
        />
      </svg>
      <span class="presence-tag" :style="{ background: cursor.color }">{{ cursor.name }}</span>
    </div>
  </div>
</template>

<style scoped>
.presence-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 5;
}

.presence-outline {
  position: absolute;
  top: 0;
  left: 0;
  border: 1.5px dashed;
  border-radius: 3px;
  opacity: 0.75;
  will-change: transform;
}

.presence-cursor {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  align-items: flex-start;
  gap: 2px;
  /* Smooth out the 50ms broadcast cadence without adding perceptible lag. */
  transition: transform 70ms linear;
  will-change: transform;
}

.presence-arrow {
  filter: drop-shadow(0 1px 2px rgb(0 0 0 / 30%));
}

.presence-tag {
  margin-top: 10px;
  padding: 1px 6px;
  border-radius: 999px;
  color: #fff;
  font-size: 0.6875rem;
  font-weight: 600;
  white-space: nowrap;
  box-shadow: 0 1px 3px rgb(0 0 0 / 25%);
}
</style>
