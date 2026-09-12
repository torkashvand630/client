<script setup lang="ts">
import './styles/main.css'
import {computed, onBeforeUnmount, onMounted, onUnmounted, reactive, ref, shallowRef, watch} from 'vue'
import {useToast} from '@nuxt/ui/composables/useToast'

import AppHeader from '@/room/simpleWb/components/AppHeader.vue'
import LayerControls from '@/room/simpleWb/components/LayerControls.vue'
import PresenceLayer from '@/room/simpleWb/components/PresenceLayer.vue'
import StyleBar from '@/room/simpleWb/components/StyleBar.vue'
import ToolBar from '@/room/simpleWb/components/ToolBar.vue'
import WhiteboardCanvas from '@/room/simpleWb/components/WhiteboardCanvas.vue'
import ZoomControls from '@/room/simpleWb/components/ZoomControls.vue'

import {useKeyboard} from '@/room/simpleWb/composables/useKeyboard'
import {usePresence} from '@/room/simpleWb/composables/usePresence'
import {useTheme} from '@/room/simpleWb/composables/useTheme'
import type {
  LayerAction,
  LayerState,
  PeerPresence,
  SelectionCapabilities,
  StyleState,
  ToolId,
  ViewportMatrix
} from './types'
import type {Whiteboard} from '@/room/simpleWb/core/whiteboard'
import {peerIdentity} from '@/room/simpleWb/core/ids'
import type {TransportState} from '@/room/simpleWb/core/transport'
import {useSimpleWbStore} from "@/room/simpleWb/simpleWbStore.ts";
import toolbar from "./toolbar.vue";
import {wbService} from "@/room/simpleWb/wbService.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import ToolbarExtra from "@/room/simpleWb/components/ToolbarExtra.vue";
import {useJoinStore} from "@/room/join/joinStore.ts";
import { useUiLayout } from "src/stores/useUiLayout.js";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";

const  {isDarkMode} = useUiLayout();
const toast = useToast()
const {theme, toggle: toggleTheme, set: setTheme} = useTheme()
const wbStore = useSimpleWbStore()
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
/** Default style for anything drawn before the user touches the style bar. */
const style = reactive<StyleState>({
  stroke: '#2563eb',
  fill: '#93c5fd',
  fillEnabled: false,
  strokeWidth: 3,
  strokeStyle: 'solid',
  opacity: 1,
  fontFamily: 'Inter, system-ui, sans-serif',
  fontSize: 24,
  fontWeight: 'normal',
  fontStyle: 'normal',
  eraserWidth: 24,
  // Deliberately fatter and softer than the shape defaults — that is the point
  // of having the brush carry its own values.
  brushWidth: 28,
  brushOpacity: 0.2
})

const board = shallowRef<Whiteboard | null>(null)
const tool = ref<ToolId>('pan')//computed(() =><ToolId> useSimpleWbStore().toolId)//
const zoom = ref(1)
const viewport = ref<ViewportMatrix>([1, 0, 0, 1, 0, 0])
const selection = ref<string[]>([])
const objectCount = ref(0)
const layers = ref<LayerState>({total: 0, position: 0, canRaise: false, canLower: false})

/** Which style controls the current selection can actually use. */
const capabilities = ref<SelectionCapabilities>({
  color: false,
  strokeWidth: false,
  fill: false,
  text: false
})
const canUndo = ref(false)
const canRedo = ref(false)
const undoLabel = ref<string | null>(null)
const redoLabel = ref<string | null>(null)
const syncSupported = ref(true)
const peerList = ref<PeerPresence[]>([])
/**
 * Transport state for the header badge. Seeded as "connecting" because the board
 * is created asynchronously (it fetches a token first), and claiming "local"
 * during that window would flash the wrong status on every load.
 */
const connection = ref<TransportState>({
  status: 'connecting',
  kind: 'broadcast',
  room: '',
  detail: 'Starting up'
})
const fileInput = ref<HTMLInputElement | null>(null)

const selfIdentity = ref({name: useUsersStore().me.name , color:'#22c55e'}) //ref(peerIdentity('pending'))
let stopPresence: (() => void) | null = null

const selectionCount = computed(() => selection.value.length)

/* ------------------------------------------------------------------ */
/* Board lifecycle                                                     */
/* ------------------------------------------------------------------ */

function onBoardReady(instance: Whiteboard): void {
  board.value = instance
  syncSupported.value = instance.channel.supported
  selfIdentity.value = {name: useUsersStore().me.name , color:'#22c55e'} // peerIdentity(instance.peerId)
  instance.setTool(tool.value)

  instance.on('selection', (uids) => {
    selection.value = uids
    // Only offer controls the selected objects can actually use — a freehand
    // path has no font, a line has no interior fill.
    capabilities.value = instance.selectionCapabilities()
    // Reflect the selection's own style back into the bar, so tweaking a
    // dropdown edits what you see rather than silently changing defaults.
    const next = instance.readSelectionStyle()
    if (next) Object.assign(style, next)
  })

  instance.on('viewport', (value) => {
    zoom.value = value
    viewport.value = [...instance.canvas.viewportTransform] as ViewportMatrix
  })

  instance.on('objects', (count) => {
    objectCount.value = count
  })

  instance.on('layers', (state) => {
    layers.value = state
  })

  instance.on('history', () => {
    canUndo.value = instance.history.canUndo
    canRedo.value = instance.history.canRedo
    undoLabel.value = instance.history.undoLabel
    redoLabel.value = instance.history.redoLabel
  })

  // A peer's theme change applies here too, so tabs stay visually in sync.
  instance.on('theme', (value) => setTheme(value))

  // Presence needs the live instance, so it is set up here rather than at
  // component scope where `board` would still be null.
  const presence = usePresence(instance)
  stopPresence = presence.stop
  syncSupported.value = presence.supported.value
  selfIdentity.value = presence.self
  watch(
      presence.connection,
      (value) => {
        connection.value = {...value}
      },
      {immediate: true}
  )
  watch(
      () => [...presence.peers.values()],
      (value) => {
        peerList.value = value.map((p) => ({...p}))
      },
      {deep: true, immediate: true}
  )

  instance.clearPeers=function (){
    console.log(presence.peers)
    presence.peers.clear()
  }
}

/* ------------------------------------------------------------------ */
/* Tool + style                                                        */
/* ------------------------------------------------------------------ */


function setTool(next: ToolId): void {
  tool.value = next
  useSimpleWbStore().toolId = next
  board.value?.setTool(next)
}

function moveLayer(action: LayerAction): void {
  void board.value?.moveSelection(action)
}

/**
 * A style change is either an edit to the live selection (undoable, synced) or
 * an update to the defaults for the next shape.
 */
function patchStyle(patch: Partial<StyleState>): void {
  Object.assign(style, patch)
  const instance = board.value
  if (!instance) return
  instance.setStyle(patch)
  if (selectionCount.value > 0) void instance.applyStyleToSelection(patch)
}

watch(theme, (value) => {
  board.value?.setTheme(value)
})

/* ------------------------------------------------------------------ */
/* Import / export                                                     */
/* ------------------------------------------------------------------ */

function download(href: string, filename: string): void {
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  link.click()
}

function stamp(): string {
  return new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
}

function exportPng(): void {
  const instance = board.value
  if (!instance) return
  if (objectCount.value === 0) {
    toast.add({
      color: 'warning',
      title: 'Nothing to export',
      description: 'Draw something first.',
      duration: 2600
    })
    return
  }
  // Bake the theme's canvas colour in, otherwise dark-mode strokes land on a
  // transparent background and look invisible in most image viewers.
 // const background = theme.value === 'dark' ? '#111827' : '#ffffff'
  const background = isDarkMode.value ? '#111827' : '#ffffff'
  download(instance.exportPNG(2, background), `whiteboard-${stamp()}.png`)
  toast.add({color: 'success', title: 'PNG exported', duration: 2200})
}

function exportJson(): void {
  const instance = board.value
  if (!instance) return
  const blob = new Blob([instance.exportJSON()], {type: 'application/json'})
  const url = URL.createObjectURL(blob)
  download(url, `whiteboard-${stamp()}.json`)
  // Revoke on the next tick so the click has definitely been processed.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  toast.add({color: 'success', title: 'JSON exported', duration: 2200})
}

function pickFile(): void {
  fileInput.value?.click()
}

async function onFileChosen(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  // Reset immediately so choosing the same file twice still fires a change.
  input.value = ''
  if (!file || !board.value) return

  try {
    const count = await board.value.importJSON(await file.text())
    board.value.fitToContent()
    toast.add({
      color: 'success',
      title: 'Board imported',
      description: `${count} object${count === 1 ? '' : 's'} loaded.`,
      duration: 3000
    })
  } catch (error) {
    toast.add({
      color: 'error',
      title: 'Import failed',
      description: error instanceof Error ? error.message : 'The file could not be read.',
      duration: 5000
    })
  }
}

/**
 * Nuxt UI has no imperative confirm service (PrimeVue's `useConfirm`), so the
 * confirmation is a `UModal` driven by this flag.
 */
const clearConfirmOpen = ref(false)

function clearBoard(): void {
  if (!useUsersStore().me.permission?.board) return
  clearConfirmOpen.value = true
}

function confirmClearBoard(): void {
  clearConfirmOpen.value = false
  void board.value?.clearBoard()
}

/* ------------------------------------------------------------------ */
/* Shortcuts                                                           */
/* ------------------------------------------------------------------ */

useKeyboard(
    () => board.value,
    {setTool, toggleTheme}
)

function boundsOf(uid: string) {
  return board.value?.boundsOf(uid) ?? null
}

onMounted(() => {
  useSimpleWbStore().mounted = true
  setTimeout(() => {
    //wbService.onResize()
  }, 1000)

})
onUnmounted(() => {
  useSimpleWbStore().mounted = false
})

onBeforeUnmount(() => {
  stopPresence?.()
})
</script>

<template>
  

  <div class="box" id="simpleWb_box">
    <div class="boxHeader">
 

        <toolbar v-if="useJoinStore().connectionState.wsConnected"/>
      <div style="flex-grow: 1 !important;"></div>
        <ToolbarExtra
            :can-undo="canUndo && !wbStore.getReadOnly"
            :can-redo="canRedo && !wbStore.getReadOnly"
            :undo-label="undoLabel"
            :redo-label="redoLabel"
            :selection-count="selectionCount"
            :object-count="objectCount"
            :theme="theme"
            :peers="peerList"
            :sync-supported="syncSupported"
            :connection="connection"
            :self-name="selfIdentity.name"
            :self-color="selfIdentity.color"
            @undo="board?.undo()"
            @redo="board?.redo()"
            @duplicate="board?.duplicateSelection()"
            @delete="board?.deleteSelection()"
            @clear="clearBoard "
            @export-png="exportPng"
            @export-json="exportJson"
            @import="pickFile"
            @toggle-theme="toggleTheme"
            />


    </div>
    <div class="boxBody">

<!--      <AppHeader
          class="app-header-slot"
          :can-undo="canUndo && !wbStore.getReadOnly"
          :can-redo="canRedo && !wbStore.getReadOnly"
          :undo-label="undoLabel"
          :redo-label="redoLabel"
          :selection-count="selectionCount"
          :object-count="objectCount"
          :theme="theme"
          :peers="peerList"
          :sync-supported="syncSupported"
          :connection="connection"
          :self-name="selfIdentity.name"
          :self-color="selfIdentity.color"
          @undo="board?.undo()"
          @redo="board?.redo()"
          @duplicate="board?.duplicateSelection()"
          @delete="board?.deleteSelection()"
          @clear="clearBoard "
          @export-png="exportPng"
          @export-json="exportJson"
          @import="pickFile"
          @toggle-theme="toggleTheme"
      >
        <template v-slot:styleBar>

        </template>
      </AppHeader>-->

      <div class="h-100 w100 simpleWbPanel">
        <WhiteboardCanvas :style="style" :theme="theme" @ready="onBoardReady">
          <PresenceLayer :peers="peerList" :viewport="viewport" :bounds-of="boundsOf"/>

          <div v-if="!wbStore.getReadOnly" class="overlay overlay--top">
            <ToolBar :tool="tool" @update:tool="setTool"/>
          </div>

          <!-- One row so the style bar and zoom controls share the bottom edge
               and can never overlap, at any width. -->
          <div class="overlay overlay--bottom">
            <StyleBar
                v-if="!wbStore.getReadOnly && (selectionCount > 0 || (wbStore.toolId != 'pan' && wbStore.toolId != 'eraser' && wbStore.toolId != 'select')) "
                :style="style"
                :tool="tool"
                :selection-count="selectionCount"
                :capabilities="capabilities"
                @patch="patchStyle"
            />
            <!-- Only meaningful with a selection, so it appears alongside the
                 style bar rather than taking up space permanently. -->
            <LayerControls v-if="!wbStore.getReadOnly && selectionCount > 0" :layers="layers" @move="moveLayer"/>
            <ZoomControls
                :zoom="zoom"
                @zoom-in="board?.zoomBy(1.2)"
                @zoom-out="board?.zoomBy(1 / 1.2)"
                @fit="board?.fitToContent()"
                @reset="board?.resetViewport()"
            />
          </div>
        </WhiteboardCanvas>
      </div>

      <!-- Hidden picker: a styled button triggers it so the UI stays consistent. -->
      <input
          ref="fileInput"
          type="file"
          accept="application/json,.json"
          class="visually-hidden"
          @change="onFileChosen"
      />

      <!-- Toasts render globally through `UApp` in App.vue, so no local
           `<Toast />` outlet is needed any more. -->
      <UModal v-model:open="clearConfirmOpen" title="Clear the board?">
        <template #body>
          <p>This removes all {{ objectCount }} objects for everyone. You can undo it.</p>
        </template>

        <template #footer>
          <div class="flex w-full justify-end gap-2">
            <UButton color="neutral" variant="outline" label="Cancel" @click="clearConfirmOpen = false" />
            <UButton color="error" label="Clear" @click="confirmClearBoard" />
          </div>
        </template>
      </UModal>
    </div>
  </div>


</template>

<style scoped>


.simpleWbPanel {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 0;
  //border: 1px solid var(--app-border);
  //border-radius: 14px;
  overflow: hidden;
  /*box-shadow: var(--app-shadow);*/
}

.overlay {
  position: absolute;
  /*z-index: 10;*/
  display: flex;
  justify-content: center;
  pointer-events: none;
}

/* Only the panels themselves take pointer events, so the canvas stays drawable
   in the transparent gaps between them. */
.overlay > * {
  pointer-events: auto;
}

.overlay--top {
  top: 0.75rem;
  left: 50%;
  transform: translateX(-50%);
}

.overlay--bottom {
  bottom: 0.75rem;
  left: 0.75rem;
  right: 0.75rem;
  align-items: flex-end;
  gap: 0.5rem;
  /* Wrap onto two rows before anything gets squashed or clipped. */
  flex-wrap: wrap-reverse;
  height: 35px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 720px) {
  .app-shell {
    gap: 0.4rem;
    padding: max(0.35rem, env(safe-area-inset-top)) max(0.35rem, env(safe-area-inset-right)) max(0.35rem, env(safe-area-inset-bottom)) max(0.35rem, env(safe-area-inset-left));
  }

  .overlay--top {
    top: 0.5rem;
  }

  .overlay--bottom {
    bottom: 0.5rem;
    left: 0.5rem;
    right: 0.5rem;
  }
}
</style>
