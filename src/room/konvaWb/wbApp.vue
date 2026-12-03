<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useToast } from '@nuxt/ui/composables'
import { useWhiteboard } from './composables/useWhiteboard'
import WhiteboardCanvas from './components/WhiteboardCanvas.vue'
import TopBar from './components/TopBar.vue'
import ToolbarDock from './components/ToolbarDock.vue'
import CompactPropertyPanel from './components/CompactPropertyPanel.vue'
import MinimapPanel from './components/MinimapPanel.vue'
import ShortcutsModal from './components/ShortcutsModal.vue'
import wb from 'src/room/konvaWb/wb.ts'

const toast = useToast()

const {
  boardName,
  isReadOnly,
  setTool,
  toggleReadOnly,
  toggleSyncViewport,
  selectAll,
  deleteSelected,
  duplicateSelected,
  bringToFront,
  sendToBack,
  undo,
  redo,
  setSelection,
  buildExportJSON,
  importFromJSON
} = useWhiteboard()

const canvasRef = ref<InstanceType<typeof WhiteboardCanvas> | null>(null)
const showGrid = ref(true)
const showMinimap = ref(true)
const shortcutsOpen = ref(false)
const isDragOverFile = ref(false)

const stageWidth = computed(() => canvasRef.value?.stageWidth ?? window.innerWidth)
const stageHeight = computed(() => canvasRef.value?.stageHeight ?? window.innerHeight)

function handleExportPng() {
  const ok = canvasRef.value?.exportAsPng(boardName.value)
  if (ok) {
    toast.add({
      title: 'Exported PNG',
      description: 'High-resolution PNG image downloaded.',
      color: 'success'
    })
  }
}

function handleExportJson() {
  const data = buildExportJSON()
  const jsonStr = JSON.stringify(data, null, 2)
  const blob = new Blob([jsonStr], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const slug = boardName.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'whiteboard'
  const a = document.createElement('a')
  a.href = url
  a.download = `${slug}-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)

  toast.add({
    title: 'Exported JSON',
    description: `Saved ${data.elements.length} elements to JSON file.`,
    color: 'success'
  })
}

async function handleImportJsonFile(file: File) {
  try {
    const text = await file.text()
    const res = importFromJSON(text)
    toast.add({
      title: 'Board Imported',
      description: `Loaded "${res.name}" (${res.count} elements) & synced across tabs.`,
      color: 'success'
    })
  } catch (err) {
    toast.add({
      title: 'Import Failed',
      description: err instanceof Error ? err.message : 'Invalid JSON file.',
      color: 'error'
    })
  }
}

// Support dragging and dropping a .json file directly onto the window
function onDragOver(e: DragEvent) {
  if (isReadOnly.value) return
  if (e.dataTransfer?.types.includes('Files')) {
    e.preventDefault()
    isDragOverFile.value = true
  }
}

function onDragLeave(e: DragEvent) {
  if (e.relatedTarget === null) {
    isDragOverFile.value = false
  }
}

function onDropFile(e: DragEvent) {
  e.preventDefault()
  isDragOverFile.value = false
  if (isReadOnly.value) return
  const file = e.dataTransfer?.files?.[0]
  if (file && (file.name.endsWith('.json') || file.type === 'application/json')) {
    handleImportJsonFile(file)
  }
}

// Global keyboard shortcuts
function handleGlobalKeyDown(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  if (
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable)
  ) {
    return
  }

  const mod = e.ctrlKey || e.metaKey
  const key = e.key.toLowerCase()

  if (mod && key === 'z') {
    e.preventDefault()
    if (e.shiftKey) redo()
    else undo()
    return
  }

  if (mod && key === 'y') {
    e.preventDefault()
    redo()
    return
  }

  if (mod && key === 'd') {
    e.preventDefault()
    duplicateSelected()
    return
  }

  if (mod && key === 'a') {
    e.preventDefault()
    selectAll()
    return
  }

  if (mod && key === '0') {
    e.preventDefault()
    canvasRef.value?.resetZoom()
    return
  }

  if (e.shiftKey && e.key === '!') {
    e.preventDefault()
    canvasRef.value?.fitToScreen()
    return
  }

  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault()
    deleteSelected()
    return
  }

  if (e.key === 'Escape') {
    setSelection([])
    setTool('select')
    return
  }

  if (e.key === '[') {
    e.preventDefault()
    sendToBack()
    return
  }

  if (e.key === ']') {
    e.preventDefault()
    bringToFront()
    return
  }

  if (e.key === '=' || e.key === '+') {
    e.preventDefault()
    canvasRef.value?.zoomIn()
    return
  }

  if (e.key === '-' || e.key === '_') {
    e.preventDefault()
    canvasRef.value?.zoomOut()
    return
  }

  if (e.key === '?') {
    e.preventDefault()
    shortcutsOpen.value = !shortcutsOpen.value
    return
  }

  if (!mod && !e.altKey && key === 'm') {
    e.preventDefault()
    toggleReadOnly()
    return
  }

  if (!mod && !e.altKey && key === 's') {
    e.preventDefault()
    toggleSyncViewport()
    return
  }

  // Block all editing shortcuts while in View Only (Read-Only) mode
  if (isReadOnly.value) {
    return
  }

  if (!mod && !e.altKey) {
    switch (key) {
      case 'v':
      case '1':
        setTool('select')
        break
      case 'h':
      case '2':
        setTool('hand')
        break
      case 'l':
        setTool('line')
        break
      case 'g':
        setTool('triangle')
        break
      case 'r':
      case '3':
        setTool('rectangle')
        break
      case 'o':
      case '4':
        setTool('ellipse')
        break
      case 'd':
      case '5':
        setTool('diamond')
        break
      case 'c':
        setTool('card')
        break
      case 't':
      case '6':
        setTool('text')
        break
      case 'p':
      case '7':
        setTool('pen')
        break
      case 'b':
      case '8':
        setTool('brush')
        break
      case 'a':
      case '9':
        setTool('smart-connector')
        break
      case 'e':
      case '0':
        setTool('eraser')
        break
    }
  }
}

onMounted(() => {
  wb.gg=canvasRef.value
  window.addEventListener('keydown', handleGlobalKeyDown)
})

onUnmounted(() => {
  wb.gg=null
  window.removeEventListener('keydown', handleGlobalKeyDown)
})
</script>

<template>


    <div
      id="miroflow-app"
      class=" overflow-hidden select-none"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop="onDropFile"
      style=""
    >
      <!-- Top Collaboration & Export Header -->
      <TopBar
        :show-grid="showGrid"
        :show-minimap="showMinimap"
        @toggle-grid="showGrid = !showGrid"
        @toggle-minimap="showMinimap = !showMinimap"
        @export-png="handleExportPng"
        @export-json="handleExportJson"
        @import-json="handleImportJsonFile"
        @open-shortcuts="shortcutsOpen = true"
      />

      <!-- Drawing Tools Dock -->
      <ToolbarDock />

      <!-- Ultra-Compact Contextual Property Panel (All Screen Sizes) -->
      <CompactPropertyPanel />

      <!-- Infinite Konva Canvas -->
      <WhiteboardCanvas ref="canvasRef" :show-grid="showGrid" />

      <!-- Draggable Viewport Minimap & Zoom Bar -->
      <MinimapPanel
        :stage-width="stageWidth"
        :stage-height="stageHeight"
        :show-minimap="showMinimap"
        @zoom-in="canvasRef?.zoomIn()"
        @zoom-out="canvasRef?.zoomOut()"
        @reset-zoom="canvasRef?.resetZoom()"
        @fit-screen="canvasRef?.fitToScreen()"
      />

      <!-- Keyboard & Touch Shortcuts Modal -->
      <ShortcutsModal v-model:open="shortcutsOpen" />

      <!-- JSON File Dropzone Overlay -->
      <div
        v-if="isDragOverFile"
        class="pointer-events-none fixed inset-3 z-50 flex items-center justify-center rounded-3xl border-4 border-dashed border-indigo-500 bg-indigo-500/15 backdrop-blur-xs"
      >
        <div class="rounded-2xl bg-white px-6 py-4 text-center shadow-2xl dark:bg-slate-900">
          <p class="text-base font-bold text-indigo-600 dark:text-indigo-400">
            Drop Whiteboard JSON File to Import
          </p>
        </div>
      </div>
    </div>

</template>
<style>
#miroflow-app {
  width: 100%;
  height: 100%;
}
header#whiteboard-header {
  position: relative;
  display: none;
}
/*nav#whiteboard-toolbar {
  position: relative;
  width: 40px;
  height: 0;
  margin: 0;
  padding: 0;
  border: none;
}*/

div#compact-property-bar {
  min-height: 35px;
  overflow: hidden;
}
section#minimap-and-zoom-panel {
  position: sticky;
}
nav#whiteboard-toolbar {
  position: relative;
  width: 100%;
  height: 0;
  margin: 0;
  padding: 0;
  border: none;
  bottom: 0px;
  top: 20px;
  display: flex;
  flex-direction: row;
  justify-content: center;
}
.whiteboard-toolbar-menu{
  display: flex;
  flex-direction: row;
  /*left:  calc(1 / 2 * 100%)!important;*/
  position: absolute;
  background-color: #0f0f0f;
}
.shapeGroupMenu {
  top: 45px;
  position: relative;
  left: 0;
  height: 40px;
  padding: 0;
  margin: 0;
}
aside#compact-property-panel {
  position: relative;
  height: 0;
  top: 40px;
  max-height: 0;
  min-height: 0;
}
#compact-property-popover{
  top: 30px;
  /*background-color: #0e4841;*/

  position: absolute;
  height: fit-content;
}
</style>
