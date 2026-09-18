<script setup lang="ts">
import { ref, computed, shallowRef } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import type { Node as PMNode } from '@tiptap/pm/model'
import { NodeSelection } from '@tiptap/pm/state'
import { DragHandle } from '@tiptap/extension-drag-handle-vue-3'
import type { DropdownMenuItem } from '@nuxt/ui'

const props = defineProps<{ editor: Editor }>()

/** The block currently hovered by the drag handle */
const currentNode = shallowRef<PMNode | null>(null)
const currentPos = ref<number>(-1)
const menuOpen = ref(false)
const dragging = ref(false)

const nodeLabel = computed(() => {
  const n = currentNode.value
  if (!n) return ''
  const names: Record<string, string> = {
    paragraph: 'Text',
    heading: `Heading ${n.attrs.level ?? ''}`.trim(),
    bulletList: 'Bullet list',
    orderedList: 'Numbered list',
    taskList: 'To-do list',
    listItem: 'List item',
    taskItem: 'To-do item',
    blockquote: 'Quote',
    codeBlock: 'Code block',
    horizontalRule: 'Divider',
    image: 'Image',
    table: 'Table',
    tableRow: 'Table row'
  }
  return names[n.type.name] ?? n.type.name
})

function onNodeChange({ node, pos }: { node: PMNode | null; pos: number }) {
  // Keep the last node while the menu is open so the actions stay targeted
  if (menuOpen.value) return
  currentNode.value = node
  currentPos.value = pos
}

/** Select the hovered block so commands operate on it */
function selectCurrent() {
  const { editor } = props
  if (!currentNode.value || currentPos.value < 0) return false
  try {
    const tr = editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, currentPos.value))
    editor.view.dispatch(tr)
    return true
  } catch {
    // Fallback: place the text cursor inside the block
    editor.commands.setTextSelection(currentPos.value + 1)
    return true
  }
}

function duplicate() {
  const { editor } = props
  const node = currentNode.value
  if (!node || currentPos.value < 0) return
  const insertAt = currentPos.value + node.nodeSize
  editor
    .chain()
    .focus()
    .insertContentAt(insertAt, node.toJSON())
    .setTextSelection(insertAt + 1)
    .run()
}

function remove() {
  const { editor } = props
  const node = currentNode.value
  if (!node || currentPos.value < 0) return
  editor.chain().focus().deleteRange({ from: currentPos.value, to: currentPos.value + node.nodeSize }).run()
}

function copyToClipboard() {
  const { editor } = props
  const node = currentNode.value
  if (!node) return
  const html = editor.view.dom.ownerDocument.createElement('div')
  html.innerHTML = editor.getHTML()
  navigator.clipboard.writeText(node.textContent).catch(() => {})
}

function moveBlock(direction: -1 | 1) {
  const { editor } = props
  const node = currentNode.value
  if (!node || currentPos.value < 0) return
  const $pos = editor.state.doc.resolve(currentPos.value)
  const parent = $pos.parent
  const index = $pos.index()
  const targetIndex = index + direction
  if (targetIndex < 0 || targetIndex >= parent.childCount) return

  const sibling = parent.child(targetIndex)
  const from = currentPos.value
  const to = from + node.nodeSize
  // Position to re-insert at, computed on the doc *after* deletion
  const insertAt = direction === -1 ? from - sibling.nodeSize : from + sibling.nodeSize

  editor
    .chain()
    .focus()
    .command(({ tr }) => {
      tr.delete(from, to)
      tr.insert(insertAt, node)
      return true
    })
    .setTextSelection(insertAt + 1)
    .run()
}

function turnInto(run: (e: Editor) => void) {
  const { editor } = props
  if (!currentNode.value || currentPos.value < 0) return
  editor.commands.setTextSelection(currentPos.value + 1)
  run(editor)
  editor.commands.focus()
}

const canTurnInto = computed(() => {
  const n = currentNode.value
  return !!n && ['paragraph', 'heading', 'blockquote', 'codeBlock', 'bulletList', 'orderedList', 'taskList'].includes(n.type.name)
})

const menuItems = computed<DropdownMenuItem[][]>(() => {
  const groups: DropdownMenuItem[][] = [
    [{ label: nodeLabel.value || 'Block', type: 'label', icon: 'i-lucide-box' }],
    [
      { label: 'Move up', icon: 'i-lucide-arrow-up', onSelect: () => moveBlock(-1) },
      { label: 'Move down', icon: 'i-lucide-arrow-down', onSelect: () => moveBlock(1) }
    ]
  ]

  if (canTurnInto.value) {
    groups.push([
      {
        label: 'Turn into',
        icon: 'i-lucide-repeat',
        children: [
          { label: 'Text', icon: 'i-lucide-pilcrow', onSelect: () => turnInto((e) => e.chain().clearNodes().setParagraph().run()) },
          { label: 'Heading 1', icon: 'i-lucide-heading-1', onSelect: () => turnInto((e) => e.chain().clearNodes().setHeading({ level: 1 }).run()) },
          { label: 'Heading 2', icon: 'i-lucide-heading-2', onSelect: () => turnInto((e) => e.chain().clearNodes().setHeading({ level: 2 }).run()) },
          { label: 'Heading 3', icon: 'i-lucide-heading-3', onSelect: () => turnInto((e) => e.chain().clearNodes().setHeading({ level: 3 }).run()) },
          { label: 'Bullet list', icon: 'i-lucide-list', onSelect: () => turnInto((e) => e.chain().clearNodes().toggleBulletList().run()) },
          { label: 'Numbered list', icon: 'i-lucide-list-ordered', onSelect: () => turnInto((e) => e.chain().clearNodes().toggleOrderedList().run()) },
          { label: 'To-do list', icon: 'i-lucide-list-checks', onSelect: () => turnInto((e) => e.chain().clearNodes().toggleTaskList().run()) },
          { label: 'Quote', icon: 'i-lucide-text-quote', onSelect: () => turnInto((e) => e.chain().clearNodes().toggleBlockquote().run()) },
          { label: 'Code block', icon: 'i-lucide-square-code', onSelect: () => turnInto((e) => e.chain().clearNodes().toggleCodeBlock().run()) }
        ]
      }
    ])
  }

  groups.push([
    { label: 'Duplicate', icon: 'i-lucide-copy', kbds: ['meta', 'D'], onSelect: duplicate },
    { label: 'Copy text', icon: 'i-lucide-clipboard', onSelect: copyToClipboard }
  ])
  groups.push([{ label: 'Delete', icon: 'i-lucide-trash-2', color: 'error', onSelect: remove }])
  return groups
})

function onHandleClick() {
  selectCurrent()
}
</script>

<template>
  <DragHandle
    :editor="editor"
    :nested="true"
    class="block-drag-handle"
    :compute-position-config="{ placement: 'left-start', offset: 8 } as any"
    :on-node-change="onNodeChange"
    :on-element-drag-start="() => (dragging = true)"
    :on-element-drag-end="() => (dragging = false)"
  >
    <UDropdownMenu
      v-model:open="menuOpen"
      :items="menuItems"
      :content="{ side: 'left', align: 'start', sideOffset: 6 }"
      :ui="{ content: 'w-56' }"
    >
      <UTooltip :text="menuOpen || dragging ? '' : 'Drag to move · Click for options'" :delay-duration="600" :disabled="menuOpen || dragging">
        <button
          type="button"
          class="block-drag-handle__grip"
          :class="{ 'is-active': menuOpen }"
          aria-label="Drag to move block, click for options"
          @click="onHandleClick"
        >
          <UIcon name="i-lucide-grip-vertical" class="size-4" />
        </button>
      </UTooltip>
    </UDropdownMenu>
  </DragHandle>
</template>
