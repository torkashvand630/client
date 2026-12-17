<template>
  <header
    id="whiteboard-toolbar"
    v-if="!store.readOnly"
    class="fixed top-3 left-1/2 -translate-x-1/2 z-10 max-w-[98vw] pointer-events-auto"
  >
    <nav
      aria-label="Whiteboard Main Toolbar"
      id="wbToolsBar"
      class="flex items-center gap-1 px-2.5 py-1.5 rounded-2xl border backdrop-blur-xl shadow-xl transition-colors"
      :class="[
        store.isDark
          ? 'bg-slate-900/92 border-slate-700/80 text-slate-100 shadow-black/40'
          : 'bg-white/95 border-slate-200/90 text-slate-800 shadow-slate-900/10'
      ]"
    >
      <!-- Brand Logo & Collaborator Presence -->
<!--      <div class="flex items-center gap-1.5 pr-2 border-r border-slate-200 dark:border-slate-700/80">
        <div
          class="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm shrink-0"
          title="MiroFlow Collaborative Whiteboard"
        >
          <Sparkles class="w-4 h-4" />
        </div>
        <span class="hidden xl:inline text-xs font-bold tracking-tight">MiroFlow</span>


        <div class="flex items-center -space-x-1.5 ml-1">
          <UTooltip
            v-for="user in store.activeCollaborators"
            :key="user.id"
            :text="user.isSelf ? `${user.name} (You — click to randomize)` : `${user.name} (Live peer)`"
          >
            <button
              type="button"
              class="w-6 h-6 rounded-full text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900 flex items-center justify-center transition-transform hover:scale-110"
              :style="{ backgroundColor: user.color }"
              @click="user.isSelf && store.regenerateIdentity()"
            >
              {{ getInitials(user.name) }}
            </button>
          </UTooltip>
        </div>
      </div>-->

      <!-- Navigation Tools: Select & Hand -->
      <div class="flex items-center gap-0.5">
        <UTooltip text="Select (V)">
          <UButton
            id="tool-select"
            size="sm"
            :color="store.activeTool === 'select' && !store.readOnly ? 'primary' : 'neutral'"
            :variant="store.activeTool === 'select' && !store.readOnly ? 'solid' : 'ghost'"
            :disabled="store.readOnly"
            square
            @click="store.setTool('select')"
          >
            <MousePointer2 class="w-4 h-4" />
          </UButton>
        </UTooltip>

        <UTooltip text="Hand / Pan (H or Space)">
          <UButton
            id="tool-hand"
            size="sm"
            :color="store.activeTool === 'hand' || store.readOnly ? 'primary' : 'neutral'"
            :variant="store.activeTool === 'hand' || store.readOnly ? 'solid' : 'ghost'"
            square
            @click="store.setTool('hand')"
          >
            <Hand class="w-4 h-4" />
          </UButton>
        </UTooltip>
      </div>
      <!-- FREEHAND PEN -->
      <UTooltip text="Freehand Pen (P)">
        <UButton
            id="tool-pen"
            size="sm"
            :color="store.activeTool === 'pen' ? 'primary' : 'neutral'"
            :variant="store.activeTool === 'pen' ? 'solid' : 'ghost'"
            square
            @click="store.setTool('pen')"
        >
          <PenTool class="w-4 h-4" />
        </UButton>
      </UTooltip>

      <!-- BRUSH / HIGHLIGHTER -->
      <UTooltip text="Brush / Highlighter (B)">
        <UButton
            id="tool-brush"
            size="sm"
            :color="store.activeTool === 'brush' ? 'primary' : 'neutral'"
            :variant="store.activeTool === 'brush' ? 'solid' : 'ghost'"
            square
            @click="store.setTool('brush')"
        >
          <Paintbrush class="w-4 h-4" />
        </UButton>
      </UTooltip>

<!--      <div class="h-5 w-px bg-slate-200 dark:bg-slate-700/80 mx-0.5" />-->

      <!-- Creation Tools (Disabled in View / Read-Only mode) -->
      <div class="flex items-center gap-0.5" :class="{ 'opacity-45 pointer-events-none': store.readOnly }">
        <!-- SHAPE GROUPS DROPDOWN (Rectangle, Ellipse, Diamond, Triangle, Line) -->
        <UPopover v-model:open="shapesMenuOpen"  portal="#wbBox" :content="{ side: 'bottom', align: 'center', sideOffset: 8 }">
          <div class="flex items-center">
            <UTooltip :text="`Shapes: ${shapeLabelMap[currentShapeTool]}`">
              <UButton
                id="tool-shape-group"
                size="sm"
                :color="isShapeGroupActive ? 'primary' : 'neutral'"
                :variant="isShapeGroupActive ? 'solid' : 'ghost'"
                class="gap-1 px-2"
              >
                <component :is="shapeIconMap[currentShapeTool]" class="w-4 h-4" />
                <ChevronDown class="w-3 h-3 opacity-75" />
              </UButton>
            </UTooltip>
          </div>

          <template #content>
            <div
              id="shape-groups-menu"
              class="p-1.5 rounded-xl min-w-[172px] flex flex-col gap-0.5 border shadow-lg"
              :class="store.isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            >
              <div class="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Shape Groups
              </div>
              <button
                v-for="item in shapeGroupItems"
                :key="item.tool"
                :id="`shape-item-${item.tool}`"
                type="button"
                class="flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
                :class="[
                  store.activeTool === item.tool
                    ? 'bg-indigo-600 text-white'
                    : store.isDark
                      ? 'hover:bg-slate-800 text-slate-200'
                      : 'hover:bg-slate-100 text-slate-700'
                ]"
                @click="selectShapeFromGroup(item.tool)"
              >
                <span class="flex items-center gap-2">
                  <component :is="item.icon" class="w-4 h-4" />
                  {{ item.label }}
                </span>
                <kbd class="text-[10px] opacity-65 font-mono">{{ item.shortcut }}</kbd>
              </button>
            </div>
          </template>
        </UPopover>

        <!-- CARD TOOL -->
        <UTooltip text="Card Tool — Title & Body (C)">
          <UButton
            id="tool-card"
            size="sm"
            :color="store.activeTool === 'card' ? 'primary' : 'neutral'"
            :variant="store.activeTool === 'card' ? 'solid' : 'ghost'"
            square
            @click="store.setTool('card')"
          >
            <CreditCard class="w-4 h-4" />
          </UButton>
        </UTooltip>

        <!-- FRAME TOOL -->
        <UTooltip text="Frame — titled container, moves its contents (F)">
          <UButton
            id="tool-frame"
            size="sm"
            :color="store.activeTool === 'frame' ? 'primary' : 'neutral'"
            :variant="store.activeTool === 'frame' ? 'solid' : 'ghost'"
            square
            @click="store.setTool('frame')"
          >
            <Frame class="w-4 h-4" />
          </UButton>
        </UTooltip>

        <!-- SMART CONNECTOR TOOL -->
        <UTooltip text="Smart Connector — Connect Objects (K)">
          <UButton
            id="tool-connector"
            size="sm"
            :color="store.activeTool === 'connector' ? 'primary' : 'neutral'"
            :variant="store.activeTool === 'connector' ? 'solid' : 'ghost'"
            square
            @click="store.setTool('connector')"
          >
            <Cable class="w-4 h-4" />
          </UButton>
        </UTooltip>

        <!-- TEXT TOOL -->
        <UTooltip text="Text (T)">
          <UButton
            id="tool-text"
            size="sm"
            :color="store.activeTool === 'text' ? 'primary' : 'neutral'"
            :variant="store.activeTool === 'text' ? 'solid' : 'ghost'"
            square
            @click="store.setTool('text')"
          >
            <Type class="w-4 h-4" />
          </UButton>
        </UTooltip>


        <!-- ERASER -->
        <UTooltip text="Eraser (E)">
          <UButton
            id="tool-eraser"
            size="sm"
            :color="store.activeTool === 'eraser' ? 'primary' : 'neutral'"
            :variant="store.activeTool === 'eraser' ? 'solid' : 'ghost'"
            square
            @click="store.setTool('eraser')"
          >
            <Eraser class="w-4 h-4" />
          </UButton>
        </UTooltip>

        <!-- LASER POINTER (auto-fading trail) -->
        <UTooltip text="Laser Pointer — trail fades away automatically (X)">
          <UButton
            id="tool-laser"
            size="sm"
            :color="store.activeTool === 'laser' ? 'primary' : 'neutral'"
            :variant="store.activeTool === 'laser' ? 'solid' : 'ghost'"
            square
            @click="store.setTool('laser')"
          >
            <Zap class="w-4 h-4" />
          </UButton>
        </UTooltip>
      </div>

      <div class="h-5 w-px bg-slate-200 dark:bg-slate-700/80 mx-0.5" />

      <!-- Own Undo / Redo -->
      <div class="flex items-center gap-0.5">
        <UTooltip text="Undo Own Action (Ctrl+Z)">
          <UButton
            id="btn-undo"
            size="sm"
            color="neutral"
            variant="ghost"
            square
            :disabled="!store.canUndo"
            @click="store.undo()"
          >
            <Undo2 class="w-4 h-4" />
          </UButton>
        </UTooltip>

        <UTooltip text="Redo Own Action (Ctrl+Y)">
          <UButton
            id="btn-redo"
            size="sm"
            color="neutral"
            variant="ghost"
            square
            :disabled="!store.canRedo"
            @click="store.redo()"
          >
            <Redo2 class="w-4 h-4" />
          </UButton>
        </UTooltip>
      </div>
<!--
      <div class="h-5 w-px bg-slate-200 dark:bg-slate-700/80 mx-0.5" />

      &lt;!&ndash; Clipboard: Copy / Paste &ndash;&gt;
      <div class="flex items-center gap-0.5">
        <UTooltip text="Copy Selection (Ctrl+C)">
          <UButton
            id="btn-toolbar-copy"
            size="sm"
            color="neutral"
            variant="ghost"
            square
            :disabled="store.selectedIds.length === 0"
            @click="store.copySelectionToClipboard()"
          >
            <ClipboardCopy class="w-4 h-4" />
          </UButton>
        </UTooltip>

        <UTooltip text="Paste (Ctrl+V)">
          <UButton
            id="btn-toolbar-paste"
            size="sm"
            color="neutral"
            variant="ghost"
            square
            :disabled="store.readOnly"
            @click="store.pasteFromClipboard()"
          >
            <ClipboardPaste class="w-4 h-4" />
          </UButton>
        </UTooltip>
      </div>

      <div class="h-5 w-px bg-slate-200 dark:bg-slate-700/80 mx-0.5" />

      &lt;!&ndash; ReadOnly (View Mode) / Edit Mode Toggle Button &ndash;&gt;
      <UTooltip :text="store.readOnly ? 'Currently View-Only — Click to switch to Edit Mode' : 'Currently Edit Mode — Click to switch to View Mode'">
        <UButton
          id="btn-toggle-readonly"
          size="xs"
          :color="store.readOnly ? 'warning' : 'primary'"
          :variant="store.readOnly ? 'soft' : 'subtle'"
          class="gap-1 font-semibold px-2.5 py-1.5 rounded-lg"
          @click="store.toggleReadOnly()"
        >
          <Eye v-if="store.readOnly" class="w-3.5 h-3.5" />
          <Pencil v-else class="w-3.5 h-3.5" />
          <span class="hidden sm:inline text-xs">{{ store.readOnly ? 'View Mode' : 'Edit Mode' }}</span>
        </UButton>
      </UTooltip>

      &lt;!&ndash; Sync Viewport Across Tabs Toggle &ndash;&gt;
      <UTooltip :text="store.syncViewportEnabled ? 'Viewport Sync ON (Pan/Zoom synced across tabs)' : 'Viewport Sync OFF (Independent camera)'">
        <UButton
          id="btn-sync-viewport"
          size="sm"
          :color="store.syncViewportEnabled ? 'success' : 'neutral'"
          :variant="store.syncViewportEnabled ? 'soft' : 'ghost'"
          square
          @click="store.syncViewportEnabled = !store.syncViewportEnabled"
        >
          <Radio class="w-4 h-4" />
        </UButton>
      </UTooltip>

      &lt;!&ndash; Dark / Light Mode Toggle &ndash;&gt;
      <UTooltip :text="store.isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'">
        <UButton
          id="btn-theme-toggle"
          size="sm"
          color="neutral"
          variant="ghost"
          square
          @click="store.toggleDarkMode()"
        >
          <Sun v-if="store.isDark" class="w-4 h-4 text-amber-400" />
          <Moon v-else class="w-4 h-4" />
        </UButton>
      </UTooltip>

      &lt;!&ndash; Export (PNG / JSON) & Import (JSON) Menu &ndash;&gt;
      <UPopover v-model:open="exportMenuOpen" :content="{ side: 'bottom', align: 'end', sideOffset: 8 }">
        <UTooltip text="Export PNG / JSON or Import JSON">
          <UButton
            id="btn-io-menu"
            size="sm"
            color="neutral"
            variant="ghost"
            class="gap-1 px-2"
          >
            <Download class="w-4 h-4" />
            <span class="hidden lg:inline text-xs font-medium">File</span>
          </UButton>
        </UTooltip>

        <template #content>
          <div
            class="p-1.5 rounded-xl min-w-[196px] flex flex-col gap-0.5 border shadow-lg"
            :class="store.isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          >
            <button
              id="btn-export-png"
              type="button"
              class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-xs font-medium transition-colors"
              :class="store.isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'"
              @click="onExportPngClick"
            >
              <ImageDown class="w-4 h-4 text-indigo-500" />
              Export as PNG Image
            </button>

            <button
              id="btn-export-json"
              type="button"
              class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-xs font-medium transition-colors"
              :class="store.isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'"
              @click="onExportJsonClick"
            >
              <FileJson class="w-4 h-4 text-emerald-500" />
              Export as JSON File
            </button>

            <button
              id="btn-import-json"
              type="button"
              :disabled="store.readOnly"
              class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-xs font-medium transition-colors disabled:opacity-40"
              :class="store.isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'"
              @click="triggerJsonFileInput"
            >
              <Upload class="w-4 h-4 text-amber-500" />
              Import from JSON File
            </button>

            <div class="h-px bg-slate-200 dark:bg-slate-700 my-0.5" />

            <button
              id="btn-clear-board"
              type="button"
              :disabled="store.readOnly || store.objects.length === 0"
              class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-xs font-medium text-rose-500 transition-colors disabled:opacity-40"
              :class="store.isDark ? 'hover:bg-rose-950/40' : 'hover:bg-rose-50'"
              @click="onClearBoardClick"
            >
              <Trash2 class="w-4 h-4" />
              Clear Whiteboard
            </button>
          </div>
        </template>
      </UPopover>-->

      <!-- Hidden JSON file input -->
      <input
        ref="fileInputRef"
        type="file"
        accept=".json,application/json"
        class="hidden"
        @change="handleFileSelected"
      />
    </nav>
  </header>
</template>

<script setup lang="ts">
import { computed, ref, type Component } from 'vue'
import {
  Cable,
  ChevronDown,
  Circle,
  ClipboardCopy,
  ClipboardPaste,
  CreditCard,
  Diamond,
  Download,
  Eraser,
  Eye,
  FileJson,
  Frame,
  Hand,
  ImageDown,
  Minus,
  Moon,
  MousePointer2,
  Paintbrush,
  Pencil,
  PenTool,
  Radio,
  Redo2,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Triangle,
  Type,
  Undo2,
  Upload,
  Zap
} from 'lucide-vue-next'
import { useWhiteboardStore } from '../stores/whiteboard'
import type { ShapeGroupTool } from '../types/whiteboard'

const emit = defineEmits<{
  (e: 'export-png'): void
  (e: 'notify', payload: { title: string; description?: string; color?: 'success' | 'error' | 'info' }): void
}>()

const store = useWhiteboardStore()

const shapesMenuOpen = ref(false)
const exportMenuOpen = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)

const shapeGroupItems: Array<{ tool: ShapeGroupTool; label: string; shortcut: string; icon: Component }> = [
  { tool: 'rectangle', label: 'Rectangle', shortcut: 'R', icon: Square },
  { tool: 'ellipse', label: 'Ellipse', shortcut: 'O', icon: Circle },
  { tool: 'diamond', label: 'Diamond', shortcut: 'D', icon: Diamond },
  { tool: 'triangle', label: 'Triangle', shortcut: '', icon: Triangle },
  { tool: 'line', label: 'Line', shortcut: 'L', icon: Minus }
]

const shapeIconMap: Record<ShapeGroupTool, Component> = {
  rectangle: Square,
  ellipse: Circle,
  diamond: Diamond,
  triangle: Triangle,
  line: Minus
}

const shapeLabelMap: Record<ShapeGroupTool, string> = {
  rectangle: 'Rectangle',
  ellipse: 'Ellipse',
  diamond: 'Diamond',
  triangle: 'Triangle',
  line: 'Line'
}

const isShapeGroupActive = computed(() =>
  ['rectangle', 'ellipse', 'diamond', 'triangle', 'line'].includes(store.activeTool)
)

const currentShapeTool = computed<ShapeGroupTool>(() => {
  if (isShapeGroupActive.value) {
    return store.activeTool as ShapeGroupTool
  }
  return store.lastShapeGroupTool
})

function selectShapeFromGroup(tool: ShapeGroupTool) {
  store.setTool(tool)
  shapesMenuOpen.value = false
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
}

function onExportPngClick() {
  exportMenuOpen.value = false
  emit('export-png')
}

function onExportJsonClick() {
  exportMenuOpen.value = false
  const jsonStr = store.exportToJsonString()
  const blob = new Blob([jsonStr], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
  a.href = url
  a.download = `miroflow-board-${stamp}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  emit('notify', { title: 'Exported JSON', description: 'Whiteboard saved as .json file.', color: 'success' })
}

function triggerJsonFileInput() {
  exportMenuOpen.value = false
  fileInputRef.value?.click()
}

function handleFileSelected(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = () => {
    const text = String(reader.result || '')
    const res = store.importFromJsonString(text)
    if (res.ok) {
      emit('notify', {
        title: 'Board Imported',
        description: `Loaded ${res.count} object(s) from ${file.name}.`,
        color: 'success'
      })
    } else {
      emit('notify', {
        title: 'Import Failed',
        description: res.error || 'Could not read whiteboard JSON.',
        color: 'error'
      })
    }
    input.value = ''
  }
  reader.readAsText(file)
}

function onClearBoardClick() {
  exportMenuOpen.value = false
  store.clearBoard()
  emit('notify', { title: 'Board Cleared', description: 'You can press Undo to restore your items.', color: 'info' })
}
</script>
