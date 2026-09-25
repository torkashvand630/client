<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { useToast } from '@nuxt/ui/composables'
import type { DropdownMenuItem } from '@nuxt/ui'
import { useExport, type ExportFormat } from '../composables/useExport'

const props = defineProps<{
  editor: Editor | undefined
  title: string
}>()

const toast = useToast()
const { exportDocument, copyAs } = useExport()
const busy = ref<ExportFormat | null>(null)

async function run(format: ExportFormat) {
  if (!props.editor) return
  busy.value = format
  try {
    await exportDocument(props.editor, format, props.title)
    if (format !== 'pdf') {
      toast.add({
        title: `Exported as ${format === 'markdown' ? 'Markdown' : 'HTML'}`,
        description: 'Your download should start automatically.',
        color: 'success',
        icon: 'i-lucide-check'
      })
    }
  } catch (err) {
    toast.add({ title: 'Export failed', description: String(err), color: 'error', icon: 'i-lucide-triangle-alert' })
  } finally {
    busy.value = null
  }
}

async function copy(format: 'markdown' | 'html') {
  if (!props.editor) return
  try {
    await copyAs(props.editor, format, props.title)
    toast.add({ title: `${format === 'markdown' ? 'Markdown' : 'HTML'} copied to clipboard`, color: 'success', icon: 'i-lucide-clipboard-check' })
  } catch (err) {
    toast.add({ title: 'Copy failed', description: String(err), color: 'error' })
  }
}

const items = computed<DropdownMenuItem[][]>(() => [
  [
    { label: 'Download', type: 'label' },
    { label: 'Markdown (.md)', icon: 'i-lucide-file-text', kbds: ['meta', 'shift', 'M'], onSelect: () => run('markdown') },
    { label: 'HTML (.html)', icon: 'i-lucide-file-code-2', kbds: ['meta', 'shift', 'H'], onSelect: () => run('html') },
    { label: 'PDF (print)', icon: 'i-lucide-file-down', kbds: ['meta', 'shift', 'P'], onSelect: () => run('pdf') }
  ],
  [
    { label: 'Copy to clipboard', type: 'label' },
    { label: 'Copy as Markdown', icon: 'i-lucide-clipboard-copy', onSelect: () => copy('markdown') },
    { label: 'Copy as HTML', icon: 'i-lucide-clipboard-copy', onSelect: () => copy('html') }
  ]
])

defineExpose({ run })
</script>

<template>
  <UDropdownMenu :items="items" :content="{ align: 'end', sideOffset: 8 }" :ui="{ content: 'w-60 z-51' }">
    <UTooltip text="Export document">
      <UButton
        id="export-menu-button"
        icon="i-lucide-download"
        label="Export"
        color="neutral"
        variant="ghost"
        size="sm"
        trailing-icon="i-lucide-chevron-down"
        :loading="busy !== null"
        :disabled="!editor"
      />
    </UTooltip>
  </UDropdownMenu>
</template>
