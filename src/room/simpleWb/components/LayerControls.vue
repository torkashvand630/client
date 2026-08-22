<script setup lang="ts">
import { computed } from 'vue'
import ToolButton from './ToolButton.vue'
import type { LayerAction, LayerState } from '@/room/simpleWb/types'
import {
  BringForwardIcon,
  BringToFrontIcon,
  LayersIcon,
  SendBackwardIcon,
  SendToBackIcon
} from '../icons.ts'

const props = defineProps<{ layers: LayerState }>()
const emit = defineEmits<{ move: [LayerAction] }>()

/**
 * Buttons are disabled when the move would be a no-op. That is why the flags
 * come from the stack rather than the selection size: a selection already on top
 * can still be lowered, just not raised.
 */
const buttons = computed(() => [
  {
    action: 'front' as LayerAction,
    icon:BringToFrontIcon,
    label: 'Bring to front',
    shortcut: 'Ctrl+Shift+]',
    disabled: !props.layers.canRaise
  },
  {
    action: 'forward' as LayerAction,
    icon:BringForwardIcon,
    label: 'Bring forward',
    shortcut: 'Ctrl+]',
    disabled: !props.layers.canRaise
  },
  {
    action: 'backward' as LayerAction,
    icon:SendBackwardIcon,
    label: 'Send backward',
    shortcut: 'Ctrl+[',
    disabled: !props.layers.canLower
  },
  {
    action: 'back' as LayerAction,
    icon:SendToBackIcon,
    label: 'Send to back',
    shortcut: 'Ctrl+Shift+[',
    disabled: !props.layers.canLower
  }
])

/** "3 / 7" — where the selection sits in the stack, counted from the bottom. */
const positionText = computed(() =>
  props.layers.position ? `${props.layers.position} / ${props.layers.total}` : '—'
)
</script>

<template>
  <section class="layerbar surface-panel" aria-label="Layer order">
<!--    <header class="layerbar-head">-->
<!--      <UIcon :name="LayersIcon" class="size-[15px]" />-->
<!--      <h2 class="layerbar-title">-->
<!--        Layer <span class="layerbar-position" data-testid="layer-position">{{ positionText }}</span>-->
<!--      </h2>-->
<!--    </header>-->
    <div class="layerbar-buttons" role="group">
      <ToolButton
        v-for="button in buttons"
        :key="button.action"
        :icon="button.icon"
        :label="button.label"
        :shortcut="button.shortcut"
        :disabled="button.disabled"
        :data-testid="`layer-${button.action}`"
        @click="emit('move', button.action)"
      />
    </div>
  </section>
</template>

<style scoped>
.layerbar {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.5rem 0.55rem 0.6rem;
  flex: 0 0 auto;
  height: 30px;
  align-items: center;
  justify-content: center;
}

.layerbar-head {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--app-text-muted);
}

.layerbar-title {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
}

.layerbar-position {
  color: var(--app-text);
  font-variant-numeric: tabular-nums;
}

.layerbar-buttons {
  display: flex;
  gap: 0.1rem;
}
</style>
