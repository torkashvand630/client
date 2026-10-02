<template>
  <div  class="box">
    <div class="boxHeader">
      {{t('files')}}
      <pod-menu :pod="pod" :zone="zone" />
    </div>
    <div class="boxBody !p-1 filePanel" >

      <div style="max-width: 100%;width: 600px;height: 35px;margin: auto">
        <UTabs v-model="tabValue" :items="options" :content="false" color="secondary"   class="w-full" />
      </div>
      <div class="autoscroll pod-scroll filePanelCenter"  >
        <div class="autoscrollInto">
          <div style="max-width: 100%;width:600px;margin-top: 10px;">
            <upload v-if="fileStore.tab.value=='upload' && us.perm.file" />
            <list v-if="fileStore.tab.value=='list'" />
          </div>

      </div>
    </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import {useFileStore} from '@/room/file/file/fileStore.ts';
import {useUsersStore} from '@/room/users/usersStore.ts';
import appData from '@/plugins/appData.ts';
import {useLocalStore} from '@/stores/localStore.ts';
import {useSettingsStore} from '@/room/settings/settingsStore.ts';
import {computed, onMounted, ref, watch} from 'vue';
import { piIcon } from '@/ui/icons.ts';
import Upload from "@/room/file/file/upload.vue";
import List from "@/room/file/file/list.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import IconArrow from "@/assets/icon/iconArrow.vue";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import PodMenu from "@/room/components/podMenu.vue";
const layout = useLayoutMStore();
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
const url = ref(appData.host + '/api/upload')
const us = useUsersStore();
const t = useLocalStore().get;
const fileStore=useFileStore()
const options = ref([
  { icon: piIcon('list'), value: 'list', label: t('fileList') },
  { icon: piIcon('cloud-upload'), value: 'upload', label: t('upload') },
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

<style >

</style>
