<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useWhiteboard } from '../composables/useWhiteboard'
import type { ToolType } from '../types/whiteboard'
import {
  MousePointer2,
  Hand,
  Minus,
  Triangle,
  Square,
  Circle,
  Diamond,
  Shapes,
  ChevronRight,
  ChevronUp,
  StickyNote,
  Type,
  Pencil,
  Highlighter,
  Workflow,
  Eraser,
  Undo2,
  Redo2,
  Eye,
  LockOpen
} from 'lucide-vue-next'
import type { Component } from 'vue'

const {
  activeTool,
  isReadOnly,
  canUndo,
  canRedo,
  setTool,
  setReadOnly,
  undo,
  redo
} = useWhiteboard()

interface ToolDef {
  id: ToolType
  label: string
  shortcut: string
  icon: Component
}

const navTools: ToolDef[] = [
  { id: 'select', label: 'Select', shortcut: 'V', icon: MousePointer2 },
  { id: 'hand', label: 'Hand (Pan)', shortcut: 'H', icon: Hand }
]

const shapeTools: ToolDef[] = [
  { id: 'line', label: 'Line', shortcut: 'L', icon: Minus },
  { id: 'triangle', label: 'Triangle', shortcut: 'G', icon: Triangle },
  { id: 'ellipse', label: 'Ellipse', shortcut: 'O', icon: Circle },
  { id: 'rectangle', label: 'Rectangle', shortcut: 'R', icon: Square },
  { id: 'diamond', label: 'Diamond', shortcut: 'D', icon: Diamond }
]

const drawTools1: ToolDef[] = [

  { id: 'pen', label: 'Freehand Pen', shortcut: 'P', icon: Pencil },
  { id: 'brush', label: 'Marker Brush', shortcut: 'B', icon: Highlighter },

]
const drawTools: ToolDef[] = [
  { id: 'card', label: 'Card (Title & Body)', shortcut: 'C', icon: StickyNote },
  { id: 'text', label: 'Text', shortcut: 'T', icon: Type },
  { id: 'smart-connector', label: 'Smart Connector Arrow', shortcut: 'A', icon: Workflow },
  { id: 'eraser', label: 'Eraser', shortcut: 'E', icon: Eraser }
]
const shapeGroupOpen = ref(false)
const lastSelectedShape = ref<ToolType>('rectangle')
const shapeTriggerRef = ref<HTMLElement | null>(null)
const shapeMenuRef = ref<HTMLElement | null>(null)

const shapeIds = new Set<ToolType>(shapeTools.map((t) => t.id))

const isShapeToolActive = computed(() => shapeIds.has(activeTool.value))

const currentShapeDef = computed<ToolDef>(() => {
  const targetId = isShapeToolActive.value ? activeTool.value : lastSelectedShape.value
  return shapeTools.find((t) => t.id === targetId) ?? shapeTools[3]
})

watch(activeTool, (nextTool) => {
  if (shapeIds.has(nextTool)) {
    lastSelectedShape.value = nextTool
  } else {
    shapeGroupOpen.value = false
  }
})

function toggleShapeGroupMenu() {
  shapeGroupOpen.value = !shapeGroupOpen.value
}

function selectShapeTool(toolId: ToolType) {
  lastSelectedShape.value = toolId
  setTool(toolId)
  shapeGroupOpen.value = false
}

function selectNonShapeTool(toolId: ToolType) {
  shapeGroupOpen.value = false
  setTool(toolId)
}

function handleOutsideClick(e: PointerEvent) {
  if (!shapeGroupOpen.value) return
  const target = e.target as Node | null
  if (!target) return
  if (shapeTriggerRef.value?.contains(target) || shapeMenuRef.value?.contains(target)) {
    return
  }
  shapeGroupOpen.value = false
}

onMounted(() => {
  window.addEventListener('pointerdown', handleOutsideClick)
})

onUnmounted(() => {
  window.removeEventListener('pointerdown', handleOutsideClick)
})
</script>

<template>
  <!-- View-Only Mode Floating Pill -->
  <aside
    v-if="isReadOnly"
    id="readonly-mode-pill"
    aria-label="View Only Mode Banner"
    class="pointer-events-auto fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-amber-300/90 bg-amber-50/95 px-3.5 py-2 text-xs font-semibold text-amber-900 shadow-xl backdrop-blur-md dark:border-amber-700/80 dark:bg-amber-950/90 dark:text-amber-100"
  >
    <Eye class="size-4 text-amber-600 dark:text-amber-400" />
    <span>View Only Mode · Drag or scroll to pan &amp; zoom</span>
    <button
      id="unlock-edit-mode-btn"
      type="button"
      class="ml-1 inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500 active:scale-95"
      @click="setReadOnly(false)"
    >
      <LockOpen class="size-3.5" />
      <span>Switch to Edit</span>
    </button>
  </aside>

  <!-- Drawing Tools Dock (Edit Mode) -->
  <nav
    v-else
    id="whiteboard-toolbar"
    aria-label="Drawing Tools"
    class="pointer-events-auto fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center rounded-2xl border border-slate-200/80 bg-white/95 p-1 shadow-xl backdrop-blur-md sm:bottom-4 sm:p-1.5 md:bottom-auto md:left-4 md:top-1/2 md:-translate-y-1/2 md:translate-x-0 md:flex-col dark:border-slate-800/80 dark:bg-slate-900/95"
  >
    <!-- Shapes Submenu Flyout (rendered outside the horizontal scroll strip so overflow-x-auto never clips it on small screens) -->
    <div
      v-if="shapeGroupOpen"
      id="shape-group-menu"
      ref="shapeMenuRef"
      role="menu"
      aria-label="Shape Tools"
      class="shapeGroupMenu absolute bottom-full left-1/2 z-50 mb-2.5 flex -translate-x-1/2 flex-col gap-1.5 rounded-2xl border border-slate-200/90 bg-white/98 p-2 shadow-2xl backdrop-blur-md md:bottom-auto md:left-full md:top-26 md:mb-0 md:ml-2.5 md:-translate-y-1/2 md:translate-x-0 dark:border-slate-800/90 dark:bg-slate-900/98"
    >
      <div class="px-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">

      </div>
      <div class="flex items-center gap-1">
        <UTooltip
          v-for="shape in shapeTools"
          :key="shape.id"
          :text="`${shape.label} (${shape.shortcut})`"
          :content="{ side: 'top', sideOffset: 8 }"
        >
          <UButton
            :id="`tool-btn-${shape.id}`"
            :color="activeTool === shape.id ? 'primary' : 'neutral'"
            :variant="activeTool === shape.id ? 'solid' : 'ghost'"
            size="md"
            square
            class="rounded-xl transition-transform active:scale-95"
            :aria-label="shape.label"
            :aria-pressed="activeTool === shape.id"
            @click="selectShapeTool(shape.id)"
          >
            <component
              :is="shape.icon"
              class="size-4.5"
              :class="shape.id === 'line' ? '-rotate-45' : ''"
            />
          </UButton>
        </UTooltip>
      </div>
    </div>

    <!-- Scrollable Tool Strip (handles ultra-narrow viewports without clipping #shape-group-menu) -->
    <div
      class="whiteboard-toolbar-menu flex max-w-[calc(100vw-1.5rem)] items-center gap-0.5 overflow-x-auto sm:gap-1 md:max-w-none md:flex-col md:overflow-visible"
    >
      <!-- Select & Hand Tools -->
      <UTooltip
        v-for="tool in navTools"
        :key="tool.id"
        :text="`${tool.label} (${tool.shortcut})`"
        :content="{ side: 'right', sideOffset: 10 }"
      >
        <UButton
          :id="`tool-btn-${tool.id}`"
          :color="activeTool === tool.id ? 'primary' : 'neutral'"
          :variant="activeTool === tool.id ? 'solid' : 'ghost'"
          size="md"
          square
          class="relative shrink-0 rounded-xl transition-transform active:scale-95"
          :aria-label="tool.label"
          :aria-pressed="activeTool === tool.id"
          @click="selectNonShapeTool(tool.id)"
        >
          <component :is="tool.icon" class="size-4.5" />
        </UButton>
      </UTooltip>
      <UTooltip
          v-for="tool in drawTools1"
          :key="tool.id"
          :text="`${tool.label} (${tool.shortcut})`"
          :content="{ side: 'right', sideOffset: 10 }"
      >
        <UButton
            :id="`tool-btn-${tool.id}`"
            :color="activeTool === tool.id ? 'primary' : 'neutral'"
            :variant="activeTool === tool.id ? 'solid' : 'ghost'"
            size="md"
            square
            class="relative shrink-0 rounded-xl transition-transform active:scale-95"
            :aria-label="tool.label"
            :aria-pressed="activeTool === tool.id"
            @click="selectNonShapeTool(tool.id)"
        >
          <component :is="tool.icon" class="size-4.5" />
        </UButton>
      </UTooltip>
      <!-- Shapes Group Trigger (Line, Triangle, Ellipse, Rectangle, Diamond) -->
      <div ref="shapeTriggerRef" class="relative shrink-0">
        <UTooltip
          :text="`Shapes: ${currentShapeDef.label} (${currentShapeDef.shortcut}) — Click to choose shape`"
          :content="{ side: 'right', sideOffset: 10 }"
        >
          <UButton
            id="shape-group-btn"
            :color="isShapeToolActive ? 'primary' : 'neutral'"
            :variant="isShapeToolActive ? 'solid' : 'ghost'"
            size="md"
            square
            class="relative rounded-xl transition-transform active:scale-95"
            aria-label="Shapes Group"
            :aria-expanded="shapeGroupOpen"
            :aria-pressed="isShapeToolActive"
            @click="toggleShapeGroupMenu"
          >
            <component
              :is="isShapeToolActive ? currentShapeDef.icon : Shapes"
              class="size-4.5"
            />
            <ChevronUp
              class="pointer-events-none absolute right-0.5 bottom-0.5 size-2.5 opacity-75 md:hidden"
            />
            <ChevronRight
              class="pointer-events-none absolute right-0.5 bottom-0.5 hidden size-2.5 opacity-75 md:block"
            />
          </UButton>
        </UTooltip>
      </div>

      <!-- Card, Text, Pen, Brush, Smart Connector, Eraser Tools -->
      <UTooltip
        v-for="tool in drawTools"
        :key="tool.id"
        :text="`${tool.label} (${tool.shortcut})`"
        :content="{ side: 'right', sideOffset: 10 }"
      >
        <UButton
          :id="`tool-btn-${tool.id}`"
          :color="activeTool === tool.id ? 'primary' : 'neutral'"
          :variant="activeTool === tool.id ? 'solid' : 'ghost'"
          size="md"
          square
          class="relative shrink-0 rounded-xl transition-transform active:scale-95"
          :aria-label="tool.label"
          :aria-pressed="activeTool === tool.id"
          @click="selectNonShapeTool(tool.id)"
        >
          <component :is="tool.icon" class="size-4.5" />
        </UButton>
      </UTooltip>

      <!-- Divider before Undo / Redo -->
      <div class="mx-0.5 h-6 w-px shrink-0 bg-slate-200 md:mx-0 md:my-0.5 md:h-px md:w-6 dark:bg-slate-800" />

      <!-- Undo & Redo Buttons inside Whiteboard Toolbar -->
      <UTooltip
        text="Undo my action (Ctrl+Z)"
        :content="{ side: 'right', sideOffset: 10 }"
      >
        <UButton
          id="undo-btn"
          color="neutral"
          variant="ghost"
          size="md"
          square
          class="shrink-0 rounded-xl transition-transform active:scale-95"
          :disabled="!canUndo"
          aria-label="Undo"
          @click="undo"
        >
          <Undo2 class="size-4.5" />
        </UButton>
      </UTooltip>

      <UTooltip
        text="Redo my action (Ctrl+Shift+Z)"
        :content="{ side: 'right', sideOffset: 10 }"
      >
        <UButton
          id="redo-btn"
          color="neutral"
          variant="ghost"
          size="md"
          square
          class="shrink-0 rounded-xl transition-transform active:scale-95"
          :disabled="!canRedo"
          aria-label="Redo"
          @click="redo"
        >
          <Redo2 class="size-4.5" />
        </UButton>
      </UTooltip>
    </div>
  </nav>
</template>
