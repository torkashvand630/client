<script setup lang="ts">
import { ref } from 'vue'
import { useColorMode } from '@vueuse/core'
import { useWhiteboard } from '../composables/useWhiteboard'
import {
  Download,
  Upload,
  Image as ImageIcon,
  Sun,
  Moon,
  Grid3x3,
  Map as MapIcon,
  Trash2,
  Shuffle,
  Users,
  Sparkles,
  Keyboard,
  Eye,
  PencilLine,
  Radio
} from 'lucide-vue-next'

const props = defineProps<{
  showGrid: boolean
  showMinimap: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle-grid'): void
  (e: 'toggle-minimap'): void
  (e: 'export-png'): void
  (e: 'export-json'): void
  (e: 'import-json', file: File): void
  (e: 'open-shortcuts'): void
}>()

const {
  currentUser,
  boardName,
  activePeers,
  isReadOnly,
  syncViewport,
  clearBoard,
  renameBoard,
  randomizeMyIdentity,
  toggleReadOnly,
  toggleSyncViewport,
  jumpToPeerViewport
} = useWhiteboard()

const colorMode = useColorMode()
const isEditingTitle = ref(false)
const titleDraft = ref(boardName.value)
const fileInputRef = ref<HTMLInputElement | null>(null)

function startEditTitle() {
  if (isReadOnly.value) return
  titleDraft.value = boardName.value
  isEditingTitle.value = true
}

function finishEditTitle() {
  isEditingTitle.value = false
  renameBoard(titleDraft.value)
}

function toggleTheme() {
  colorMode.value = colorMode.value === 'dark' ? 'light' : 'dark'
}

function triggerImportJson() {
  if (isReadOnly.value) return
  fileInputRef.value?.click()
}

function onFileSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    emit('import-json', file)
  }
  input.value = ''
}
</script>

<template>
  <header
    id="whiteboard-header"
    class="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 p-3"
  >
    <!-- Left Island: Brand + Board Title + View/Edit Mode Toggle + Sync Viewport Toggle -->
    <div
      class="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/95 px-3 py-1.5 shadow-lg backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/95"
    >
      <div class="flex items-center gap-2 pr-1">
        <div
          class="flex size-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm"
        >
          <Sparkles class="size-4" />
        </div>
        <div class="flex flex-col">
          <input
            v-if="isEditingTitle && !isReadOnly"
            v-model="titleDraft"
            class="w-40 rounded border border-indigo-500 bg-transparent px-1.5 py-0.5 text-sm font-semibold outline-none sm:w-52"
            autofocus
            @blur="finishEditTitle"
            @keydown.enter="finishEditTitle"
          />
          <button
            v-else
            id="board-title-btn"
            type="button"
            class="max-w-[140px] truncate rounded px-1.5 py-0.5 text-left text-sm font-semibold text-slate-800 sm:max-w-[200px] dark:text-slate-100"
            :class="
              isReadOnly
                ? 'cursor-default opacity-90'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800'
            "
            :title="isReadOnly ? 'Board title (View Mode)' : 'Click to rename board'"
            @click="startEditTitle"
          >
            {{ boardName }}
          </button>
        </div>
      </div>

      <div class="h-5 w-px bg-slate-200 dark:bg-slate-800" />

      <!-- Mode Toggle Button: Edit Mode <-> View Mode (Read-Only) -->
      <UTooltip
        :text="
          isReadOnly
            ? 'Currently in View Mode (Read-Only) — Click or press M to switch to Edit Mode'
            : 'Currently in Edit Mode — Click or press M to switch to View Mode (Read-Only)'
        "
      >
        <button
          id="mode-toggle-btn"
          type="button"
          class="flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-all active:scale-95"
          :class="
            isReadOnly
              ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-900/60'
              : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60'
          "
          :aria-pressed="isReadOnly"
          aria-label="Toggle View or Edit Mode"
          @click="toggleReadOnly"
        >
          <Eye v-if="isReadOnly" class="size-3.5 shrink-0" />
          <PencilLine v-else class="size-3.5 shrink-0" />
          <span>{{ isReadOnly ? 'View Mode' : 'Edit Mode' }}</span>
        </button>
      </UTooltip>

      <!-- Sync Viewport Toggle Button -->
      <UTooltip
        :text="
          syncViewport
            ? 'Viewport Sync ON — Pan & zoom is synced across tabs (Click or press S to unsync)'
            : 'Sync Viewport across tabs — Pan & zoom together in real time (S)'
        "
      >
        <button
          id="sync-viewport-btn"
          type="button"
          class="flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-all active:scale-95"
          :class="
            syncViewport
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
              : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
          "
          :aria-pressed="syncViewport"
          aria-label="Toggle Sync Viewport"
          @click="toggleSyncViewport"
        >
          <span
            v-if="syncViewport"
            class="size-2 rounded-full bg-emerald-500 animate-pulse"
          />
          <Radio v-else class="size-3.5 shrink-0" />
          <span class="hidden sm:inline">{{ syncViewport ? 'Viewport Synced' : 'Sync Viewport' }}</span>
          <span class="sm:hidden">{{ syncViewport ? 'Synced' : 'Sync' }}</span>
        </button>
      </UTooltip>
    </div>

    <!-- Right Island: Collaborators + Export/Import + View & Theme Toggles -->
    <div
      class="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white/95 px-2.5 py-1.5 shadow-lg backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/95"
    >
      <!-- Live Users Presence -->
      <div class="flex items-center gap-1.5 pr-1">
        <UTooltip :text="`You: ${currentUser.name} (Click to randomize)`">
          <button
            id="current-user-pill"
            type="button"
            class="flex items-center gap-1.5 rounded-full py-1 pl-2 pr-2.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-90"
            :style="{ backgroundColor: currentUser.color }"
            @click="randomizeMyIdentity"
          >
            <span class="size-2 rounded-full bg-white animate-pulse" />
            <span class="hidden sm:inline">{{ currentUser.name }}</span>
            <Shuffle class="size-3 opacity-80" />
          </button>
        </UTooltip>

        <!-- Connected Peers from other Browser Tabs (Click avatar to jump to peer's viewport) -->
        <div
          v-if="activePeers.length > 0"
          class="flex items-center -space-x-1.5"
          aria-label="Active collaborators"
        >
          <UTooltip
            v-for="peer in activePeers.slice(0, 4)"
            :key="peer.id"
            :text="`${peer.name} (${peer.isReadOnly ? 'Viewing' : 'Editing'}${peer.syncViewport ? ' · Synced' : ''}) — Click to jump to view`"
          >
            <button
              type="button"
              class="relative flex size-7 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold text-white shadow-xs transition-transform hover:z-10 hover:scale-110 dark:border-slate-900"
              :style="{ backgroundColor: peer.color }"
              :aria-label="`Jump to ${peer.name}'s viewport`"
              @click="jumpToPeerViewport(peer.id)"
            >
              {{ peer.name.split(' ').map((w) => w[0]).join('') }}
              <span
                v-if="peer.syncViewport"
                class="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border border-white bg-emerald-500 dark:border-slate-900"
              />
            </button>
          </UTooltip>
          <div
            v-if="activePeers.length > 4"
            class="flex size-7 items-center justify-center rounded-full border-2 border-white bg-slate-700 text-[10px] font-semibold text-white dark:border-slate-900"
          >
            +{{ activePeers.length - 4 }}
          </div>
        </div>

        <UBadge
          v-else
          color="neutral"
          variant="subtle"
          size="sm"
          class="hidden lg:inline-flex items-center gap-1"
        >
          <Users class="size-3" />
          <span>1 online · Open tab to sync</span>
        </UBadge>
      </div>

      <div class="h-5 w-px bg-slate-200 dark:bg-slate-800" />

      <!-- Export PNG -->
      <UTooltip text="Export Whiteboard as PNG">
        <UButton
          id="export-png-btn"
          color="neutral"
          variant="soft"
          size="sm"
          class="gap-1.5"
          @click="emit('export-png')"
        >
          <ImageIcon class="size-4" />
          <span class="hidden md:inline text-xs font-medium">PNG</span>
        </UButton>
      </UTooltip>

      <!-- Export JSON -->
      <UTooltip text="Export Whiteboard as JSON">
        <UButton
          id="export-json-btn"
          color="neutral"
          variant="soft"
          size="sm"
          class="gap-1.5"
          @click="emit('export-json')"
        >
          <Download class="size-4" />
          <span class="hidden md:inline text-xs font-medium">JSON</span>
        </UButton>
      </UTooltip>

      <!-- Import JSON (hidden/disabled in Read-Only mode) -->
      <UTooltip
        v-if="!isReadOnly"
        text="Import Whiteboard from JSON"
      >
        <UButton
          id="import-json-btn"
          color="neutral"
          variant="soft"
          size="sm"
          class="gap-1.5"
          @click="triggerImportJson"
        >
          <Upload class="size-4" />
          <span class="hidden md:inline text-xs font-medium">Import</span>
        </UButton>
      </UTooltip>
      <input
        ref="fileInputRef"
        type="file"
        accept=".json,application/json"
        class="hidden"
        @change="onFileSelected"
      />

      <div class="h-5 w-px bg-slate-200 dark:bg-slate-800" />

      <!-- Toggle Dot Grid -->
      <UTooltip :text="props.showGrid ? 'Hide Dot Grid' : 'Show Dot Grid'">
        <UButton
          id="toggle-grid-btn"
          :color="props.showGrid ? 'primary' : 'neutral'"
          :variant="props.showGrid ? 'subtle' : 'ghost'"
          size="sm"
          square
          aria-label="Toggle Dot Grid"
          @click="emit('toggle-grid')"
        >
          <Grid3x3 class="size-4" />
        </UButton>
      </UTooltip>

      <!-- Toggle Minimap -->
      <UTooltip :text="props.showMinimap ? 'Hide Minimap' : 'Show Minimap'">
        <UButton
          id="toggle-minimap-btn"
          :color="props.showMinimap ? 'primary' : 'neutral'"
          :variant="props.showMinimap ? 'subtle' : 'ghost'"
          size="sm"
          square
          aria-label="Toggle Minimap"
          @click="emit('toggle-minimap')"
        >
          <MapIcon class="size-4" />
        </UButton>
      </UTooltip>

      <!-- Shortcuts Help -->
      <UTooltip text="Keyboard & Touch Shortcuts (?)">
        <UButton
          id="shortcuts-btn"
          color="neutral"
          variant="ghost"
          size="sm"
          square
          aria-label="Shortcuts"
          @click="emit('open-shortcuts')"
        >
          <Keyboard class="size-4" />
        </UButton>
      </UTooltip>

      <!-- Clear Board (hidden in Read-Only mode) -->
      <UTooltip v-if="!isReadOnly" text="Clear Board">
        <UButton
          id="clear-board-btn"
          color="error"
          variant="ghost"
          size="sm"
          square
          aria-label="Clear Board"
          @click="clearBoard"
        >
          <Trash2 class="size-4" />
        </UButton>
      </UTooltip>

      <!-- Dark / Light Mode Toggle -->
      <UTooltip :text="colorMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'">
        <UButton
          id="theme-toggle-btn"
          color="neutral"
          variant="ghost"
          size="sm"
          square
          aria-label="Toggle Dark or Light Mode"
          @click="toggleTheme"
        >
          <Sun v-if="colorMode === 'dark'" class="size-4 text-amber-400" />
          <Moon v-else class="size-4 text-slate-700" />
        </UButton>
      </UTooltip>
    </div>
  </header>
</template>
