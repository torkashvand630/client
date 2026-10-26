<template>
  <div   style="max-width: 300px">

    <div class="fileUploaddescription">
      <p>{{ t('office_upload_allow_file') }}</p>

      <p></p>
      <p>Word File : DOCX , DOC , DOT , ODT , FODT , RTF , TXT</p>
      <p>PowerPoint : PPTX , PPT , PPS , POT , ODP , FODP</p>
      <p>Excel : XLSX , ODS , FODS</p>
      <p>pdf : PDF</p>
      <p></p>
    </div>

    <UFileUpload
        v-model="file"
        name="file"
        accept=".PDF, .DOCX, .DOC, .DOT, .ODT, .FODT, .RTF, .TXT, .PPTX, .PPT, .PPS, .POT, .ODP, .FODP, .XLSX, .ODS, .FODS"
        :multiple="false"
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
import {useUsersStore} from '@/room/users/usersStore.ts';
import appData from '@/plugins/appData.ts';
import {useLocalStore} from '@/stores/localStore.ts';
import {useSettingsStore} from '@/room/settings/settingsStore.ts';
import { onMounted, ref } from 'vue';
import { piIcon } from '@/ui/icons.ts';

const url = ref(appData.host + '/api/uploadOffice')
const us = useUsersStore();
const t = useLocalStore().get;

let accepted=".jpg, .pdf, .png, .jpeg "

const toast = useToast();

const file = ref<File | null>(null);
const uploading = ref(false);
const progress = ref(0);

function startUpload() {
  const f = file.value;
  if (!f) return;

  const maxSize = useSettingsStore().clientConfig.maxOfficeUploadFileSize * 1024 * 1024;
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
      toast.add({ title: 'Error', description: 'Office file upload failed', color: 'error' });
    }
  };

  xhr.onerror = () => {
    uploading.value = false;
    toast.add({ title: 'Error', description: 'Office file upload failed', color: 'error' });
  };

  xhr.send(formData);
}

const onAdvancedUpload = () => {
  toast.add({ title: 'Success', description: 'Office File Uploaded', color: 'info' });
};

function uploaded() {
  // $q.notify({
  //     type: 'positive',
  //     message: 'upload completed'
  // })
}
onMounted(()=>{
  const setStore=useSettingsStore()

  if(setStore.clientConfig.ExternalOfficeFileServer){
    //url.value=setStore.clientConfig.ExternalFileServerUrl+'/api/uploadOffice';
    url.value=appData.host + '/fs/api/uploadOffice';
  }
  console.log(url.value)
})
function onRejected(rejectedEntries: any) {
  toast.add({ title: 'Error', description: 'max file size or file type error', color: 'error' });
}
</script>

<style scoped>

</style>
