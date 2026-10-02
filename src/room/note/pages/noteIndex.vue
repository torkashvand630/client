<script setup lang="ts">
import type {EditorCustomHandlers, EditorToolbarItem} from '@nuxt/ui'
import type {Editor} from '@tiptap/core'
import {TaskList, TaskItem} from '@tiptap/extension-list'
import {TableKit} from '@tiptap/extension-table'
import {CellSelection} from '@tiptap/pm/tables'
import {CodeBlockShiki} from 'tiptap-extension-code-block-shiki'
import {ImageUpload} from '../components/editor/ImageUploadExtension'
import {useRoute} from "vue-router";
import {type Component, computed, onMounted, ref, useTemplateRef} from "vue";
import {useEditorEmojis} from "@/room/note/composables/useEditorEmojis.ts";
import {useEditorMentions} from "@/room/note/composables/useEditorMentions.ts";
import {useEditorDragHandle} from "@/room/note/composables/useEditorDragHandle.ts";
import {useEditorSuggestions} from "@/room/note/composables/useEditorSuggestions.ts";
import {useEditorToolbar} from "@/room/note/composables/useEditorToolbar.ts";
import {
  COLORS,
  getRandomColor,
  getRandomName,
  useEditorCollaboration
} from "@/room/note/composables/useEditorCollaboration.ts";
import PodMenu from "@/room/components/podMenu.vue";
import {useLocalStore} from "@/stores/localStore.ts";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import { TextAlign } from '@tiptap/extension-text-align'
import BlockDragHandle from '../components/editor/BlockDragHandle.vue'
import {useNoteStore} from "@/room/note/noteStore.ts";
import ExportMenu from "@/room/note/components/ExportMenu.vue";

//import { useState} from "nuxt/app";
//import {useEditorCompletion} from "@/room/note/composables/useEditorCompletion.ts";
const t = useLocalStore().get;
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
const us = useUsersStore()
const route = useRoute()
//const runtimeConfig = useRuntimeConfig()
const store = useNoteStore()
const room = computed(() => route.query.room as string | undefined)

// const user = useState('user', () => ({
//   name: getRandomName(),
//   color: getRandomColor()
// }))

//const appConfig = useAppConfig()

const editorRef = useTemplateRef('editorRef')
//let editorRef = ref()
//const { extension: Completion, handlers: aiHandlers, isLoading: aiLoading } = useEditorCompletion(editorRef)

const {
  enabled: collaborationEnabled,
  ready: collaborationReady,
  extensions: collaborationExtensions,
  connectedUsers
} = useEditorCollaboration({
  room: room.value,
  host: "",
  user: {
    name: useUsersStore().me.name,
    color: COLORS[getRandomColor()]
  }
})

// Set primary color for the app
/*if (collaborationEnabled) {
  appConfig.ui.colors.primary = getRandomColor()
}*/

// Custom handlers for editor (merged with AI handlers)
const customHandlers = {
  imageUpload: {
    canExecute: (editor: Editor) => editor.can().insertContent({type: 'imageUpload'}),
    execute: (editor: Editor) => editor.chain().focus().insertContent({type: 'imageUpload'}),
    isActive: (editor: Editor) => editor.isActive('imageUpload'),
    isDisabled: undefined
  },
  table: {
    canExecute: (editor: Editor) => editor.can().insertTable({rows: 3, cols: 3, withHeaderRow: true}),
    execute: (editor: Editor) => editor.chain().focus().insertTable({rows: 3, cols: 3, withHeaderRow: true}),
    isActive: (editor: Editor) => editor.isActive('table'),
    isDisabled: undefined
  }
  /*...aiHandlers*/
} satisfies EditorCustomHandlers

const {items: emojiItems, extension: Emoji} = useEditorEmojis()
const {items: mentionItems} = useEditorMentions(connectedUsers)
const {items: suggestionItems} = useEditorSuggestions(customHandlers)
const {getItems: getDragHandleItems, onNodeChange} = useEditorDragHandle(customHandlers)
const {toolbarItems, bubbleToolbarItems, getImageToolbarItems, getTableToolbarItems} = useEditorToolbar(customHandlers)

// Default content - only used when Y.js document is empty
const content = ref(` `)

// Set initial content for collaborative documents (only if empty)
function onCreate({editor}: { editor: Editor }) {
  if (!collaborationEnabled) return

  const storageKey = `editor-initialized-${room.value}`

  // Skip if already initialized this session (handles HMR)
  if (sessionStorage.getItem(storageKey)) return

  // Wait for Y.js to sync existing content from server before checking if empty
  setTimeout(() => {
    const text = editor.state.doc.textContent.trim()
    if (!text) {
      editor.commands.setContent(content.value, {contentType: 'markdown'})
    }
    sessionStorage.setItem(storageKey, 'true')
  }, 500)
}

function onUpdate(value: string) {
  if (!collaborationEnabled) {
    content.value = value
  }
}

const extensions = computed(() => [
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  CodeBlockShiki.configure({
    defaultTheme: 'material-theme',
    themes: {
      light: 'material-theme-lighter',
      dark: 'material-theme-palenight'
    }
  }),
  Emoji,
  ImageUpload,
  TableKit,
  TaskList,
  TaskItem,
  ...collaborationExtensions.value
])
const items: EditorToolbarItem[][] = [
  // History controls
  [{
    kind: 'undo',
    icon: 'i-lucide-undo',
    tooltip: { text: 'Undo' }
  }, {
    kind: 'redo',
    icon: 'i-lucide-redo',
    tooltip: { text: 'Redo' }
  }],
  // Block types
  [{
    icon: 'i-lucide-heading',
    tooltip: { text: 'Headings' },
    content: {
      align: 'start'
    },
    items: [{
      kind: 'heading',
      level: 1,
      icon: 'i-lucide-heading-1',
      label: 'Heading 1'
    }, {
      kind: 'heading',
      level: 2,
      icon: 'i-lucide-heading-2',
      label: 'Heading 2'
    }, {
      kind: 'heading',
      level: 3,
      icon: 'i-lucide-heading-3',
      label: 'Heading 3'
    }, {
      kind: 'heading',
      level: 4,
      icon: 'i-lucide-heading-4',
      label: 'Heading 4'
    }]
  }, {
    icon: 'i-lucide-list',
    tooltip: { text: 'Lists' },
    content: {
      align: 'start'
    },
    items: [{
      kind: 'bulletList',
      icon: 'i-lucide-list',
      label: 'Bullet List'
    }, {
      kind: 'orderedList',
      icon: 'i-lucide-list-ordered',
      label: 'Ordered List'
    }]
  }, {
    kind: 'blockquote',
    icon: 'i-lucide-text-quote',
    tooltip: { text: 'Blockquote' }
  }, {
    kind: 'codeBlock',
    icon: 'i-lucide-square-code',
    tooltip: { text: 'Code Block' }
  }, {
    kind: 'horizontalRule',
    icon: 'i-lucide-separator-horizontal',
    tooltip: { text: 'Horizontal Rule' }
  }],
  // Text formatting
  [{
    kind: 'mark',
    mark: 'bold',
    icon: 'i-lucide-bold',
    tooltip: { text: 'Bold' }
  }, {
    kind: 'mark',
    mark: 'italic',
    icon: 'i-lucide-italic',
    tooltip: { text: 'Italic' }
  }, {
    kind: 'mark',
    mark: 'underline',
    icon: 'i-lucide-underline',
    tooltip: { text: 'Underline' }
  }, {
    kind: 'mark',
    mark: 'strike',
    icon: 'i-lucide-strikethrough',
    tooltip: { text: 'Strikethrough' }
  }, {
    kind: 'mark',
    mark: 'code',
    icon: 'i-lucide-code',
    tooltip: { text: 'Code' }
  }],
  // Link
  [{
    kind: 'link',
    icon: 'i-lucide-link',
    tooltip: { text: 'Link' }
  }],
  // Text alignment
  [{
    icon: 'i-lucide-align-justify',
    tooltip: { text: 'Text Align' },
    content: {
      align: 'end'
    },
    items: [{
      kind: 'textAlign',
      align: 'left',
      icon: 'i-lucide-align-left',
      label: 'Align Left'
    }, {
      kind: 'textAlign',
      align: 'center',
      icon: 'i-lucide-align-center',
      label: 'Align Center'
    }, {
      kind: 'textAlign',
      align: 'right',
      icon: 'i-lucide-align-right',
      label: 'Align Right'
    }, {
      kind: 'textAlign',
      align: 'justify',
      icon: 'i-lucide-align-justify',
      label: 'Align Justify'
    }]
  }]
]

onMounted(()=>{
  setTimeout(() => {
    store.editorRef = editorRef.value ;
   /* let fff = editorRef
    fff.value?.editor?.setEditable(false)
    //fff?.setEditable(false)
    console.log(store.editorRef.value)*/
  }, 1000)

})
</script>

<template>
  <div class="box">

    <div class="boxHeader">
      {{ t('notes') }}
      <div v-if="us.perm.notes">
          <UButton variant="soft" :label="t('edit')" :color="store.manualEdit ? 'primary' : 'neutral'" size="sm"
              icon="lucide:square-pen" @click="store.manualEditBtnClick()" />
      </div>
      <div>
        <ExportMenu     :editor="editorRef?.editor" :title="t('export')" />
        <pod-menu :pod="pod" :zone="zone"/>
      </div>

    </div>
    <div class="boxBody noteBoxBody"  >
      <div ref="scrollRef" class="autoscroll pod-scroll">
        <div class="autoscrollInto">
          <UEditor
              v-if="collaborationReady && store.render"
              ref="editorRef"
              :editable="store.manualEdit"
              v-slot="{ editor, handlers }"
              :model-value="collaborationEnabled ? undefined : content"
              content-type="markdown"
              :extensions="extensions"

              :starter-kit="collaborationEnabled ? { undoRedo: false } : undefined"
              :handlers="customHandlers"
              autofocus
              :placeholder="store.manualEdit ?  'Write, type / for commands...' : '' "
              class=""
              :ui="{
      base: 'p-4 sm:p-14',
      content: 'max-w-4xl mx-auto noteEditor'
    }"
              @update:model-value="onUpdate"
              @create="onCreate"
          >
            <BlockDragHandle v-if="editor" :editor="editor" />
            <UEditorToolbar v-if="store.manualEdit"  :editor="editor" :items="items"
                            class="sm:px-4  sticky top-0 inset-x-0   z-3  py-1 bg-default  overflow-x-auto UEditorToolbar " />
<!--            <UEditorDragHandle  icon="lucide:panel-left" :editor="editor" :options="{placement: 'left-start'}" />-->
<!--            <AppHeader>
              <EditorCollaborationUsers :users="connectedUsers" />

              <UEditorToolbar
                  :editor="editor"
                  :items="toolbarItems"
              />
            </AppHeader>-->

            <UEditorToolbar
                :editor="editor"
                :items="bubbleToolbarItems"
                layout="bubble"
                :should-show="({ editor, view, state }: any) => {
        if (editor.isActive('imageUpload') || editor.isActive('image') || state.selection instanceof CellSelection) {
          return false
        }
        const { selection } = state
        return view.hasFocus() && !selection.empty
      }"
            >
              <template #link>
                <EditorLinkPopover :editor="editor" />
              </template>
            </UEditorToolbar>

            <UEditorToolbar
                :editor="editor"
                :items="getImageToolbarItems(editor)"
                layout="bubble"
                :should-show="({ editor, view }: any) => {
        return editor.isActive('image') && view.hasFocus()
      }"
            />

            <UEditorToolbar
                :editor="editor"
                :items="getTableToolbarItems(editor)"
                layout="bubble"
                :should-show="({ editor, view }: any) => {
        return editor.state.selection instanceof CellSelection && view.hasFocus()
      }"

            />

            <UEditorEmojiMenu
                :editor="editor"
                :items="emojiItems"
            />

            <UEditorMentionMenu
                :editor="editor"
                :items="mentionItems"
            />

            <UEditorSuggestionMenu
                :editor="editor"
                :items="suggestionItems"
            />

<!--            <UEditorDragHandle-->
<!--                v-slot="{ ui, onClick }"-->
<!--                :editor="editor"-->
<!--                @node-change="onNodeChange"-->
<!--            >-->
<!--              <UButton-->
<!--                  icon="lucide:panel-left"-->
<!--                  color="neutral"-->
<!--                  variant="ghost"-->
<!--                  size="sm"-->
<!--                  :class="ui.handle()"-->
<!--                  @click="(e: MouseEvent) => {-->
<!--          e.stopPropagation()-->
<!--          const node = onClick()-->

<!--          handlers.suggestion?.execute(editor, { pos: node?.pos }).run()-->
<!--        }"-->
<!--              />-->

<!--              <UDropdownMenu-->
<!--                  v-slot="{ open }"-->
<!--                  :modal="false"-->
<!--                  :items="getDragHandleItems(editor)"-->
<!--                  :content="{ side: 'left' }"-->
<!--                  :ui="{ content: 'w-48', label: 'text-xs' }"-->
<!--                  @update:open="editor.chain().setMeta('lockDragHandle', $event).run()"-->
<!--              >-->
<!--                <UButton-->
<!--                    color="neutral"-->
<!--                    variant="ghost"-->
<!--                    active-variant="soft"-->
<!--                    size="sm"-->
<!--                    icon="lucide:panel-left"-->
<!--                    active="true"-->
<!--                    :class="ui.handle()"-->
<!--                />-->
<!--              </UDropdownMenu>-->
<!--            </UEditorDragHandle>-->
          </UEditor>
        </div>
      </div>
    </div>
  </div>

</template>

<style>
/*.noteBoxBody {
  display: block;
}*/
.noteBoxBody{
  direction: ltr!important;
}
.collaboration-carets__caret {
  border-left: 1px solid #0d0d0d;
  border-right: 1px solid #0d0d0d;
  margin-left: -1px;
  margin-right: -1px;
  pointer-events: none;
  position: relative;
  word-break: normal;
}

.collaboration-carets__label {
  border-radius: 3px 3px 3px 0;
  color: #0d0d0d;
  font-size: 12px;
  font-style: normal;
  font-weight: 600;
  left: -1px;
  line-height: normal;
  padding: 0.1rem 0.3rem;
  position: absolute;
  top: -1.4em;
  user-select: none;
  white-space: nowrap;
}
/*:root {
  --ui-bg: white;
}

.dark {
  --ui-bg: black;
}*/

html.dark .tiptap .shiki,
html.dark .tiptap .shiki span {
  color: var(--shiki-dark) !important;
  background-color: var(--ui-bg-muted) !important;
}

div.autoscroll1 {
  overflow: auto;
  /*margin-inline-end: 0px;*/
  width:calc(100% + 15px) ;
  padding-inline-end: 15px;
}

div.autoscroll1:hover {

  /*overflow: auto;*/
  /*!*padding-right: 1px;*!*/
  width:calc(100% + 5px) ;
  /*!*margin-inline-end: 10px;*!*/
  /*padding-inline-end: 20px;*/
  /*width:calc(100% - 20px) ;*/
}
div.autoscroll1:hover .autoscrollInto{
  padding-inline-end: 0px;
}
.autoscrollInto1 {
  padding-inline-end: 15px;
  /*width: calc(100% - 30px);*/
  /*overflow: hidden;*/
}
/*.UEditorToolbar{
  display: flex;
  justify-content: center;
}*/
</style>
