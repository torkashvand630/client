<script setup lang="ts">

import {Download, FileJson, ImageDown, Trash2, Upload , MoreVertical} from "lucide-vue-next";
import {useWhiteboardStore} from "@/room/wb/stores/whiteboard.ts";
import {ref} from "vue";
import wb from "@/room/wb/wb.ts";
import {useUiLayout} from "src/stores/useUiLayout";
const {  isDarkMode} = useUiLayout();
const store = useWhiteboardStore()


const exportMenuOpen = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)
function onExportPngClick(){
  //useWhiteboardStore().fitAllToScreen()
  setTimeout(()=>{
    const dataUrl = wb.canvasRef.value?.exportAsPng()
    if (!dataUrl) {
      //pushNotification({ title: 'Export Failed', description: 'Canvas is not ready.', color: 'error' })
      return
    }
    const a = document.createElement('a')
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
    a.href = dataUrl
    a.download = `miroflow-board-${stamp}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    //pushNotification({ title: 'Exported PNG', description: 'High-resolution PNG image downloaded.', color: 'success' })
  },0)

}

function onExportJsonClick(){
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
}
function triggerJsonFileInput(){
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
      /*emit('notify', {
        title: 'Board Imported',
        description: `Loaded ${res.count} object(s) from ${file.name}.`,
        color: 'success'
      })*/
    } else {
      // emit('notify', {
      //   title: 'Import Failed',
      //   description: res.error || 'Could not read whiteboard JSON.',
      //   color: 'error'
      // })
    }
    input.value = ''
  }
  reader.readAsText(file)
}

function onClearBoardClick(){

}

</script>

<template>
  <UPopover v-model:open="exportMenuOpen" portal="#wbBox"    :ui="{ content: 'z-51' }" :content="{ side: 'bottom', align: 'end', sideOffset: 8  }">
    <UTooltip text="Export PNG / JSON or Import JSON">
      <UButton
          id="btn-io-menu"
          size="sm"
          color="neutral"
          variant="ghost"
          class="gap-1 px-2"
      >
        <MoreVertical class="w-4 h-4" />
        <span class="hidden lg:inline text-xs font-medium">File</span>
      </UButton>
    </UTooltip>

    <template #content>
      <div
          class="p-1.5 rounded-xl min-w-[196px] flex flex-col gap-0.5 border shadow-lg  "
          :class="isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
      >
        <button
            id="btn-export-png"
            type="button"
            class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-xs font-medium transition-colors"
            :class="isDarkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'"
            @click="onExportPngClick"
        >
          <ImageDown class="w-4 h-4 text-indigo-500" />
          Export as PNG Image
        </button>

        <button
            id="btn-export-json"
            type="button"
            class="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-xs font-medium transition-colors"
            :class="isDarkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'"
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
            :class="isDarkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'"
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
            :class="isDarkMode? 'hover:bg-rose-950/40' : 'hover:bg-rose-50'"
            @click="onClearBoardClick"
        >
          <Trash2 class="w-4 h-4" />
          Clear Whiteboard
        </button>
      </div>
    </template>
  </UPopover>

  <!-- Hidden JSON file input -->
  <input
      ref="fileInputRef"
      type="file"
      accept=".json,application/json"
      class="hidden"
      @change="handleFileSelected"
  />
</template>

<style scoped>

</style>