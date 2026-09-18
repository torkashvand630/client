<script setup lang="ts">
import type { NodeViewProps } from '@tiptap/vue-3'
import { NodeViewWrapper } from '@tiptap/vue-3'
import {ref, useTemplateRef} from "vue";
import {useSettingsStore} from "@/room/settings/settingsStore.ts";
import appData from "@/plugins/appData.ts";

const props = defineProps<NodeViewProps>()

const fileUploadRef = useTemplateRef('fileUploadRef')

const error = ref<string | null>(null)
const loading = ref(false)
interface UploadResult {
  Url: string
  name: string
  originalName: string
  size: number
  type: string
}
 async function uploadImage(file: File): Promise<UploadResult> {
  /*if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    throw new Error(`Unsupported image type: ${file.type || 'unknown'}`)
  }
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
    throw new Error(`"${file.name}" is larger than ${MAX_IMAGE_MB} MB`)
  }*/
   const setStore=useSettingsStore()
  const form = new FormData()
  form.append('file', file, file.name)

  form.append('meetid', setStore.meetID.toString());
   let url = appData.host+ '/api/uploadNote'
   if(setStore.clientConfig.ExternalFileServer){
     url= appData.host+ '/fs/api/uploadNote';
   }

  const res = await fetch(url, { method: 'POST', body: form })
  if (!res.ok) {
    let message = `Upload failed (HTTP ${res.status})`
    try {
      const data = (await res.json()) as { error?: string }
      if (data.error) message = data.error
    } catch {
      /* ignore */
    }
    throw new Error(message)
  }
  return (await res.json()) as UploadResult
}

//const { csrf, headerName } = useCsrf()
// const upload = useUpload('http://localhost:3001/api/upload', {
//   formKey: 'file',
//   multiple: false,
//  /* headers: { [headerName]: csrf }*/
// })

async function onFileChange() {
  const target = fileUploadRef.value?.inputRef
  if (!target) {
    return
  }

  loading.value = true
  error.value = null

  try {

    const result = await uploadImage(target.files[0])
    console.log(result)
    const pos = props.getPos()
    if (typeof pos !== 'number') {
      return
    }

    props.editor
      .chain()
      .focus()
      .deleteRange({ from: pos, to: pos + 1 })
      .setImage({ src: appData.host + result.Url })
     // .setImage({ src:'http://localhost:3001/'+ result.url || `/images/${result.pathname}` })
      .run()
  } catch (e) {
    error.value = (e as Error & { data: { message: string } }).data.message || 'An unknown error occurred'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <NodeViewWrapper>
    <UFileUpload
      ref="fileUploadRef"
      accept="image/*"
      label="Upload an image"
      :description="error || 'SVG, PNG, JPG or GIF (max. 2MB)'"
      :preview="false"
      class="min-h-48"
      :ui="{ description: error ? 'text-error' : '' }"
      @update:model-value="onFileChange"
    >
      <template #leading>
        <UAvatar
          :icon="error ? 'i-lucide-alert-circle' : loading ? 'i-lucide-loader-circle' : 'i-lucide-image'"
          size="xl"
          :ui="{ icon: [loading && 'animate-spin', error && 'text-error'] }"
        />
      </template>
    </UFileUpload>
  </NodeViewWrapper>
</template>
