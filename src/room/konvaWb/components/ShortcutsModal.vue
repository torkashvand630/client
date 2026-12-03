<script setup lang="ts">
import { X, Smartphone, MousePointerClick } from 'lucide-vue-next'

const open = defineModel<boolean>('open', { default: false })

const shortcuts = [
  { key: 'M', desc: 'Toggle View Mode (Read-Only) / Edit Mode' },
  { key: 'S', desc: 'Toggle Sync Viewport across tabs' },
  { key: 'V / 1', desc: 'Select & Transform tool' },
  { key: 'H / Space', desc: 'Hand tool / Hold Space to pan' },
  { key: 'L', desc: 'Line shape (Shapes group)' },
  { key: 'G', desc: 'Triangle shape + caption (Double-click to edit)' },
  { key: 'O', desc: 'Ellipse shape + caption (Double-click to edit)' },
  { key: 'R', desc: 'Rectangle shape + caption (Double-click to edit)' },
  { key: 'D', desc: 'Diamond shape + caption (Double-click to edit)' },
  { key: 'C', desc: 'Card tool (Editable Title & Body)' },
  { key: 'T', desc: 'Text label (Double-click any shape/text to edit)' },
  { key: 'P', desc: 'Freehand Pen' },
  { key: 'B', desc: 'Highlighter Brush' },
  { key: 'A', desc: 'Smart Connector Arrow (Anchor ports + Elbow/Curved/Direct)' },
  { key: 'E', desc: 'Eraser' },
  { key: 'Shift + Click', desc: 'Multi-select / Toggle selection' },
  { key: 'Ctrl/Cmd + D', desc: 'Duplicate selected elements' },
  { key: 'Delete / Backspace', desc: 'Delete selected elements' },
  { key: '[  /  ]', desc: 'Send to Back / Bring to Front' },
  { key: 'Ctrl/Cmd + Z', desc: 'Undo your own changes only' },
  { key: 'Ctrl/Cmd + Shift + Z', desc: 'Redo your own changes only' },
  { key: '+ / - / Ctrl+0', desc: 'Zoom in / Zoom out / Reset 100%' }
]
</script>

<template>
  <UModal v-model:open="open" title="Shortcuts & Touch Guide">
    <template #body>
      <div class="space-y-4">
        <div
          class="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-200"
        >
          <Smartphone class="mt-0.5 size-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <div>
            <p class="font-semibold">Touch Screen & Multi-Tab Sync</p>
            <p class="mt-0.5 opacity-90">
              Use 2 fingers to pinch-to-zoom and pan anywhere on touch screens. Open this URL in a second browser tab to see live cursors, instant BroadcastChannel sync, and independent per-user Undo/Redo!
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          <div
            v-for="item in shortcuts"
            :key="item.key"
            class="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 px-2.5 py-1.5 text-xs dark:border-slate-800"
          >
            <span class="text-slate-600 dark:text-slate-300">{{ item.desc }}</span>
            <kbd
              class="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200"
            >
              {{ item.key }}
            </kbd>
          </div>
        </div>
      </div>
    </template>
  </UModal>
</template>
