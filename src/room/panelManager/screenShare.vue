<template>
  <div class="box">
    <div class="boxHeader"  >
      {{t('screenSharing')}}
      <pod-menu :pod="pod" :zone="zone"/>
    </div>
    <div class="boxBody screenShare">
      <video id="screenShareVideo" ref="videoElement"  autoplay playsinline></video>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useRtcStore } from 'src/room/webrtc/rtcStore';
import { ref } from 'vue';
import type { LocalTrack, RemoteTrack } from 'livekit-client';
import { RemoteAudioTrack } from 'livekit-client';
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import PodMenu from "@/room/components/podMenu.vue";
import {useLocalStore} from "@/stores/localStore.ts";
const t = useLocalStore().get;
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
const rtcStore = useRtcStore();
const videoElement = ref<HTMLMediaElement | null>(null);
onMounted(() => {
  console.log('screen mount');
  if (videoElement.value) {
    rtcStore.screenVideoElement = videoElement.value;

    if (rtcStore.screenVideoTrack !== undefined) {
      let m = rtcStore.screenVideoTrack as LocalTrack | RemoteTrack;
      m.attach(<HTMLMediaElement>rtcStore.screenVideoElement);
    }

    if (rtcStore.screenAudioTrack !== undefined && rtcStore.screenAudioTrack instanceof RemoteAudioTrack) {
      let m = rtcStore.screenAudioTrack as LocalTrack | RemoteTrack;
      m.attach(<HTMLMediaElement>rtcStore.screenVideoElement);
      //console.error("ok")
    }
  }
  // console.log(rtcStore.screenVideoElement)
  //appActions.renderScreenShare()
});
</script>

<style scoped>
#screenShareVideo {
  max-width: 100%;
  max-height: 100%;
}
.screenShare {
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  padding: 4px;
}
</style>
