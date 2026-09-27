<template>
  <div  v-if="useRtcStore().mediaFile=='' " style="display: flex;flex-direction: column;gap: 15px">
    <UFileUpload
        v-model="localFile"
        v-if="us.perm.player"
        accept="audio/*,video/*"
        :multiple="false"
        variant="button"
        :label="t('yourDevice')"
        @change="onFileSelect"
    />
    <UButton v-if="localFile!=null " :label="t('startMediaPlayer')" @click="localFileChange" color="neutral" />
  </div>
  <div v-else>
    <UButton @click="closeMediaFile" :label="t('stopMediaPlayer')" color="warning" />
  </div>

</template>
<script setup lang="ts">
import { useLocalStore } from 'src/stores/localStore';
import { ref } from 'vue';
import { usePlayerStore } from 'src/room/player/playerStore';
import videoPlayer from 'src/room/player/videoPlayer';
import { useUsersStore } from 'src/room/users/usersStore';
import { useRtcStore } from 'src/room/webrtc/rtcStore.ts';
import { rtcRoom } from 'src/room/webrtc/rtcRoom.ts';

const t = useLocalStore().get;
const playerStore = usePlayerStore();
const us = useUsersStore();
const localFile = ref<File | null>(null)
const submit = async () => {
  console.log(playerStore.tmpUrl);
  videoPlayer.publishBtnClick();
};
function onFileSelect(event:any) {
  console.log(localFile.value);
  // const reader = new FileReader();
  //
  // reader.onload = async (e) => {
  //   src.value = e.target.result;
  // };
  //
  // reader.readAsDataURL(file);
}
function localFileChange() {
  console.log(localFile.value)
  if (!rtcRoom.allowPublishVideo()) return;
  if(localFile.value){
    useRtcStore().mediaFile = URL.createObjectURL(localFile.value)
  }
}

function closeMediaFile() {
  useRtcStore().mediaFile = ''
}
</script>



<style scoped>

</style>
