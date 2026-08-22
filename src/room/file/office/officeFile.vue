<template>
  <div class="box">
    <div class="boxHeader">
      <span>office file</span>
      <pod-menu :pod="pod" :zone="zone"/>
    </div>
    <div class="boxBody" style="align-items: center">
      <div style="max-width: 100%;width: 600px;margin-top: 10px;height: 35px">
        <UTabs v-model="tabValue" :items="options" :content="false" class="w-full" />
      </div>
      <div style="max-width: 100%;width: 600px;margin-top: 20px;overflow: hidden ">
        <upload v-if="fileStore.tab.value=='upload' && us.perm.office"/>
        <list v-if="fileStore.tab.value=='list'"/>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import {useUsersStore} from '@/room/users/usersStore.ts';
import appData from '@/plugins/appData.ts';
import {useLocalStore} from '@/stores/localStore.ts';
import {useSettingsStore} from '@/room/settings/settingsStore.ts';
import {computed, onMounted, ref, watch} from 'vue';
import { piIcon } from '@/ui/icons.ts';
import Upload from "@/room/file/office/upload.vue";
import List from "@/room/file/office/list.vue";
import {useOfficeFileStore} from "@/room/file/office/officeFileStore.ts";
import PodMenu from "@/room/components/podMenu.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";

const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
const url = ref(appData.host + '/api/upload')
const us = useUsersStore();
const t = useLocalStore().get;
const fileStore = useOfficeFileStore()
const options = ref([
  {icon: piIcon('list'), value: 'list', label: t('fileList')},
  {icon: piIcon('cloud-upload'), value: 'upload', label: t('upload')},
]);

const tabValue = computed({
  get: () => fileStore.tab.value,
  set: (v: string) => {
    if (!v) return;
    fileStore.tab.value = v;
  },
});

function onRejected(rejectedEntries: any) {
  // Notify plugin needs to be installed
  // https://v2.quasar.dev/quasar-plugins/notify#Installation
  // $q.notify({
  //     type: 'negative',
  //     message: 'max file size or file type error'
  // })
}
</script>

<style scoped>

</style>
