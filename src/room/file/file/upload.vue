<template>
  <div class="fileUploadPanel" style="max-width: 300px">

    <div class="p-2">
      <p>{{ t('upload_allow_file') }} </p>
      <p>{{accepted}}</p>

    </div>


    <UFileUpload
        v-model="file"
        name="file"
        :accept="accepted"
        :multiple="false"
        :description="t('upload')"
        label="Drag and drop files to here to upload."
        class="w-full min-h-40"
    />

    <UProgress v-if="uploading" v-model="progress" class="mt-3" />

    <div class="mt-3 flex justify-center">
      <UButton
          color="neutral"
          :label="t('upload')"
          :icon="piIcon('cloud-upload')"
          :disabled="!file || uploading"
          :loading="uploading"
          @click="startUpload"
      />
    </div>
  </div>
</template>
<script setup lang="ts">
import {useToast} from "@nuxt/ui/composables/useToast";
//import {useFileStore} from 'src/room/file/fileStore';
import {useUsersStore} from '@/room/users/usersStore.ts';
import appData from '@/plugins/appData.ts';
import {useLocalStore} from '@/stores/localStore.ts';
import {useSettingsStore} from '@/room/settings/settingsStore.ts';
import { onMounted, ref } from 'vue';
import { piIcon } from '@/ui/icons.ts';

const url = ref(appData.host + '/api/upload')
const us = useUsersStore();
const t = useLocalStore().get;
let accepted=ref(".jpg, .pdf, .png, .jpeg ")
const toast = useToast();

const file = ref<File | null>(null);
const uploading = ref(false);
const progress = ref(0);

function startUpload() {
  const f = file.value;
  if (!f) return;

  const maxSize = useSettingsStore().clientConfig.maxUploadFileSize * 1024 * 1024;
  if (maxSize > 0 && f.size > maxSize) {
    onRejected(f);
    return;
  }

  uploading.value = true;
  progress.value = 0;

  const formData = new FormData();
  formData.append('file', f);
  formData.append('meetid', useSettingsStore().meetID.toString());
  formData.append('from', useUsersStore().me.id);

  const xhr = new XMLHttpRequest();
  xhr.open('POST', url.value, true);
  xhr.setRequestHeader('Access-Control-Allow-Origin', '*');

  xhr.upload.onprogress = (e) => {
    if (e.lengthComputable) progress.value = Math.round((e.loaded / e.total) * 100);
  };

  xhr.onload = () => {
    uploading.value = false;
    if (xhr.status >= 200 && xhr.status < 300) {
      file.value = null;
      onAdvancedUpload();
    } else {
      toast.add({ title: 'Error', description: 'File upload failed', color: 'error' });
    }
  };

  xhr.onerror = () => {
    uploading.value = false;
    toast.add({ title: 'Error', description: 'File upload failed', color: 'error' });
  };

  xhr.send(formData);
}

const onAdvancedUpload = () => {
  toast.add({ title: 'Success', description: 'File Uploaded', color: 'info' });
};

function uploaded() {
  // $q.notify({
  //     type: 'positive',
  //     message: 'upload completed'
  // })
}
onMounted(()=>{

  const setStore=useSettingsStore()
  console.log(setStore.clientConfig);
  if(setStore.clientConfig.OfficeToPdfConvert){
    accepted.value = accepted.value + ", .docx, .doc, .odt, .txt, .rtf, .xml, .xlsx, .xls, .ods, .csv, .pptx, .ppt, .odp, .vsd, .odg, .html"
  }
  if(setStore.clientConfig.ExternalFileServer){
    url.value=setStore.clientConfig.ExternalFileServerUrl+'/api/upload';
    url.value= appData.host+ '/fs/api/upload';
  }
  console.log(url.value)
})
function onRejected(rejectedEntries: any) {
  toast.add({ title: 'Error', description: 'max file size or file type error', color: 'error' });
}
</script>

<style scoped>

</style>
