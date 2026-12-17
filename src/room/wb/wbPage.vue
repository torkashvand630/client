<template>
  <UApp>

    <main style="width: 100%;height: 100%"

      id="whiteboard-app"
      class="relative w-screen h-screen overflow-hidden"
      :class="isDarkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'"
    >
      <!-- Top Whiteboard Toolbar -->
      <WhiteboardToolbar
        @export-png="handleExportPng"
        @notify="pushNotification"
      />

      <!-- Infinite Konva Whiteboard Canvas -->
      <WhiteboardCanvas ref="canvasRef" />

      <!-- Compact Floating Property Panel (Style Inspector) anchored near selected object -->
      <PropertyPanel @edit-field="handleEditField" />

      <!-- Minimap with Draggable Viewport Box & Zoom Controls -->
      <WhiteboardMinimap />

      <!-- Bottom-Left Collaboration & Mode Status Pill -->
<!--      <footer
        id="status-hud"
        class="fixed bottom-4 left-4 z-30 pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs backdrop-blur-xl shadow-md transition-colors"
        :class="[
          isDarkMode
            ? 'bg-slate-900/88 border-slate-700/80 text-slate-300'
            : 'bg-white/92 border-slate-200/90 text-slate-600'
        ]"
      >
        <span
          class="w-2.5 h-2.5 rounded-full shrink-0"
          :style="{ backgroundColor: store.currentUser.color }"
        />
        <span class="font-semibold">{{ store.currentUser.name }}</span>
        <span class="opacity-40">•</span>
        <span>{{ store.objects.length }} items</span>
        <template v-if="peerCount > 0">
          <span class="opacity-40">•</span>
          <span class="text-emerald-500 font-medium flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {{ peerCount }} live {{ peerCount === 1 ? 'tab' : 'tabs' }}
          </span>
        </template>
        <template v-if="store.readOnly">
          <span class="opacity-40">•</span>
          <span class="text-amber-500 font-semibold">Read-Only View</span>
        </template>
      </footer>-->

      <!-- Lightweight Toast Notification Banner -->
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 translate-y-2"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 translate-y-2"
      >
        <div
          v-if="banner"
          role="status"
          class="fixed bottom-16 left-4 z-50 px-3.5 py-2 rounded-xl border shadow-lg text-xs backdrop-blur-xl flex items-center gap-2"
          :class="[
            isDarkMode
              ? 'bg-slate-900/95 border-slate-700 text-slate-100'
              : 'bg-white/95 border-slate-200 text-slate-800'
          ]"
        >
          <span
            class="w-2 h-2 rounded-full"
            :class="{
              'bg-emerald-500': banner.color === 'success',
              'bg-rose-500': banner.color === 'error',
              'bg-indigo-500': !banner.color || banner.color === 'info'
            }"
          />
          <div>
            <div class="font-semibold">{{ banner.title }}</div>
            <div v-if="banner.description" class="opacity-75 text-[11px]">
              {{ banner.description }}
            </div>
          </div>
        </div>
      </Transition>

    </main>

  </UApp>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import WhiteboardToolbar from './components/WhiteboardToolbar.vue'
import WhiteboardCanvas from './components/WhiteboardCanvas.vue'
import PropertyPanel from './components/PropertyPanel.vue'
import WhiteboardMinimap from './components/WhiteboardMinimap.vue'
import { useWhiteboardStore } from './stores/whiteboard'
import "src/room/wb/assets/main.css"
import wb from "@/room/wb/wb.ts";
import {useUiLayout} from "src/stores/useUiLayout";

const {  isDarkMode} = useUiLayout();
const store = useWhiteboardStore()
const canvasRef = ref<InstanceType<typeof WhiteboardCanvas> | null>(null)

//const peerCount = computed(() => Object.keys(store.remoteCursors).length)

const banner = ref<{ title: string; description?: string; color?: 'success' | 'error' | 'info' } | null>(null)
let bannerTimer: number | null = null

function pushNotification(payload: { title: string; description?: string; color?: 'success' | 'error' | 'info' }) {
  banner.value = payload
  if (bannerTimer) clearTimeout(bannerTimer)
  bannerTimer = window.setTimeout(() => {
    banner.value = null
  }, 3200)
}

function handleExportPng() {
  const dataUrl = canvasRef.value?.exportAsPng()
  if (!dataUrl) {
    pushNotification({ title: 'Export Failed', description: 'Canvas is not ready.', color: 'error' })
    return
  }
  const a = document.createElement('a')
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
  a.href = dataUrl
  a.download = `miroflow-board-${stamp}.png`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  pushNotification({ title: 'Exported PNG', description: 'High-resolution PNG image downloaded.', color: 'success' })
}

function handleEditField(payload: { id: string; field: 'caption' | 'card-title' | 'card-body' | 'text' }) {
  canvasRef.value?.openEditorForObject(payload.id, payload.field)
}

onMounted(() => {
  store.initCollaboration()
  store.undoStack=[]
  store.redoStack=[]
  wb.canvasRef= canvasRef
})

onBeforeUnmount(() => {
  store.destroyCollaboration()
  store.undoStack=[]
  store.redoStack=[]
})
</script>
