<script setup lang="ts">
import { computed } from 'vue'
import ToolButton from './ToolButton.vue'
import { FitScreenIcon, ZoomInIcon, ZoomOutIcon } from '../icons.ts'

const props = defineProps<{ zoom: number }>()

const emit = defineEmits<{
  zoomIn: []
  zoomOut: []
  fit: []
  reset: []
}>()

const percent = computed(() => `${Math.round(props.zoom * 100)}%`)
</script>

<template>
  <div class="zoom-controls surface-panel" role="group" aria-label="Zoom">
    <ToolButton
      :icon="ZoomOutIcon"
      label="Zoom out"
      shortcut="Ctrl+-"
      @click="emit('zoomOut')"
    />
    <button
      type="button"
      class="zoom-readout"
      title="Reset zoom to 100%"
      aria-label="Reset zoom to 100 percent"
      @click="emit('reset')"
    >
      {{ percent }}
    </button>
    <ToolButton
      :icon="ZoomInIcon"
      label="Zoom in"
      shortcut="Ctrl+="
      @click="emit('zoomIn')"
    />
    <span class="zoom-divider" aria-hidden="true" />
    <ToolButton icon="solar:minimize-square-outline" label="Zoom to fit" @click="emit('fit')" />
  </div>
</template>

<style scoped>
/*.zoom-controls {
  display: flex;
  align-items: center;
  gap: 0.125rem;
  padding: 0.3rem;
  !* Never squashed: the style bar yields space instead. *!
  flex: 0 0 auto;
  margin-left: auto;
}*/
.zoom-controls {
  display: flex;
  align-items: center;
  gap: 0.125rem;
  /* padding: 0.3rem; */
  background-color: #00000000;
  flex: 0 0 auto;
  /* background: none; */
  margin-left: auto;
  border: none;
  box-shadow: none;
  opacity: 1;
  backdrop-filter: none;
}
.zoom-readout {
  min-width: 52px;
  height: 32px;
  padding: 0 0.35rem;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--app-text);
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}

.zoom-readout:hover {
  background: var(--app-surface-2);
}

.zoom-divider {
  width: 1px;
  height: 22px;
  margin: 0 0.15rem;
  background: var(--app-border);
}
</style>
