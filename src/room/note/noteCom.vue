<script setup lang="ts">
import PodMenu from "@/room/components/podMenu.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";

import {useLocalStore} from "@/stores/localStore.ts";
import {ref, watch} from "vue";
import { TextAlign } from '@tiptap/extension-text-align'
import type { EditorToolbarItem } from '@nuxt/ui'
import {useNoteStore} from "@/room/note/noteStore.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";

const us = useUsersStore()

const store = useNoteStore()
const value = ref(`This toolbar showcases **all available formatting options** using built-in handlers. Try the different controls to see them in action!

You can apply **bold**, *italic*, <u>underline</u>, ~~strikethrough~~, and \`inline code\` formatting to your text.
`)
//watch(store.data, (u) => (console.log(u)), { deep: true })
watch(value, (u) => (console.log(u)), { deep: true })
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
const t = useLocalStore().get;
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
const editorRef = ref(null)
const value2 = ref('<h1>Hello World</h1>\n')
function onUpdate(value: any) {
 // console.log(value)
  //console.log(editorRef)
  store.SendData(JSON.stringify(value))
}
</script>

<template>
  <div class="box">
          <div class="boxHeader">
            {{t('notes')}}
            <div>
              <UTooltip v-if="us.me.role  " :text="t('edit')" :content="{ side: 'bottom' }">
                <UButton
                         variant="ghost" :color="store.editorId == us.me.id ? 'primary' : 'neutral'" size="sm"
                         icon="lucide:square-pen" @click="store.sendMeAsEditor()"
                         class="!w-8 ms-1"/>
              </UTooltip>
            </div>
            <pod-menu :pod="pod" :zone="zone"/>
          </div>
    <div class="boxBody" style="align-items: center">
      <UEditor
          ref="editorRef"
          v-if="store.render"
          v-slot="{ editor }"
          v-model="store.data"
          content-type="json"
          :editable="store.editable"
          @update:model-value="onUpdate"
          :extensions="[TextAlign.configure({ types: ['heading', 'paragraph'] })]"
          class="w-full min-h-37 flex flex-col gap-4"
      >
        <UEditorToolbar :editor="editor" :items="store.editorId == us.me.id ? items : []" class="sm:px-8 overflow-x-auto" />
      </UEditor>
    </div>
  </div>
</template>

<style scoped>

</style>