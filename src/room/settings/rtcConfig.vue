<template>
  <div class="p-2 rtcConfigBox">

    <div class="rtcConfigItem">
      <label>video Codec</label>
      <USelect v-model="rtcStore.codecValue" :items="rtcStore.codecOption" placeholder="codecOption"
               class="w-full  md:w-56" :ui="{ content: 'z-60' }" />
    </div>
    <div class="rtcConfigItem">
      <label>video Presets</label>
      <USelectMenu v-model="rtcStore.videoPresetsValue" :items="rtcStore.videoPresets" label-key="label"
                   placeholder="videoPresets" class="w-full md:w-56" :ui="{ content: 'z-60' }" />
    </div>
    <div class="rtcConfigItem">
      <label>frameRate</label>
      <USelect v-model="rtcStore.frameRateValue" :items="frameRateOption" placeholder="frameRateOption"
               class="w-full md:w-56" :ui="{ content: 'z-60' }" />
    </div>
    <div class="rtcConfigItem">
      <label>screen share Presets</label>
      <USelectMenu v-model="rtcStore.screenPresetsValue" :items="rtcStore.screenPresets" label-key="label"
                   placeholder="screenPresets" class="w-full md:w-56" :ui="{ content: 'z-60' }" />
    </div>
    <div class="rtcConfigItem">
      <label>screen frameRate</label>
      <USelect v-model="rtcStore.screenFrameRateValue" :items="screenFrameRateOption"
               placeholder="screenFrameRateOption" class="w-full md:w-56" :ui="{ content: 'z-60' }" />
    </div>
    <UButton color="neutral" :icon="piIcon('send')" @click="reconnect" :label="t('save')" />
  </div>
</template>
<script setup lang="ts">
import { piIcon } from "src/ui/icons";

import {onMounted, ref} from 'vue';
//import appActions from "src/room/webrtc/webrtpClient";
import {useLocalStore} from 'src/stores/localStore';
import {settings} from 'src/room/webrtc/settings';
import {useUsersStore} from 'src/room/users/usersStore';
import {useRtcStore} from 'src/room/webrtc/rtcStore';
import {rtcRoom} from 'src/room/webrtc/rtcRoom';
//import {sleep} from 'src/room/professionalWhiteboard/util';
import appData from 'src/plugins/appData';

const us = useUsersStore();
const rtcStore = useRtcStore()
const t = useLocalStore().get;
const frameRateOption = ref([5, 8, 10, 13, 15, 17, 20, 25])
const screenFrameRateOption = ref([3, 5, 7, 10, 13, 15, 20, 25])

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

const submitting = ref(false)

async function reconnect() {
  submitting.value = true
  rtcRoom.disconnectRoom()
  await sleep(1000)
  await rtcRoom.connectWebrtc()
  await sleep(1000)
  submitting.value = false
}

const selectedCity = ref();
const cities = ref([
  {name: 'New York', code: 'NY'},
  {name: 'Rome', code: 'RM'},
  {name: 'London', code: 'LDN'},
  {name: 'Istanbul', code: 'IST'},
  {name: 'Paris', code: 'PRS'}
]);
onMounted(() => {
  console.log('device');
  settings.addCodec()
  // for (let i=5 ; i<31 ;i++){
  //   frameRateOption.value.push(i)
  // }

});
</script>


<style scoped>
.rtcConfigItem {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-bottom: 20px;
}
</style>
