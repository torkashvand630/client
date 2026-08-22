<template>
  <div ref="myRef"  class="participant participantLocal" :style="rtcStore.pinUser || !rtcStore.pinLocalMediaFile ? rtcStore.getVideoSize : rtcStore.getPinVideoSize">
    <div class="participantItem">
      <video id="localMediaFile" :muted="rtcStore.muted" controls autoplay class="participantVideo"></video>
    </div>
    <div class="rtcUserInfo">
      <div class="rtcUserInfoInto">
        <UButton variant="ghost" small :color="rtcStore.pinLocalMediaFile ? 'info' : '' " :icon="piIcon('bookmark')" @click="pinBtnClick" class="!text-xs" />
        <UButton variant="ghost" small color="warning" :icon="piIcon('times')" @click="close" class="!mx-1 " />
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { piIcon } from "src/ui/icons";
import { useRtcStore } from 'src/room/webrtc/rtcStore.ts';
import {onMounted, onUnmounted, ref} from 'vue';
import { rtcRoom } from 'src/room/webrtc/rtcRoom.ts';

import { useUsersStore } from 'src/room/users/usersStore.ts';
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import {useLocalStore} from "src/stores/localStore.ts";
const rtcStore = useRtcStore();
let stream: any = null;
let trackList: [];
const t=useLocalStore().get;
const myRef = ref()
function close(){

  rtcStore.mediaFile='';
  rtcStore.pinLocalMediaFile=false;
}

function pinBtnClick() {
  if (rtcStore.pinUser) {
    rtcStore.pinUser.isPin = false
   // rtcStore.unPinBoxRef && rtcStore.pinUser?.ref && rtcStore.unPinBoxRef.insertBefore(rtcStore.pinUser?.ref , rtcStore.unPinBoxRef.firstChild)
    rtcStore.pinUser=null;
  }
  if(rtcStore.pinLocalMediaFile){
    //rtcStore.unPinBoxRef && rtcStore.localFileRef && rtcStore.unPinBoxRef.appendChild(myRef.value)
    rtcStore.pinLocalMediaFile=false;
  }else {
    //rtcStore.pinBoxRef  && rtcStore.pinBoxRef.appendChild(myRef.value)
    rtcStore.pinLocalMediaFile=true;
  }

    rtcStore.getVideoSize

}

onMounted(() => {
  console.log('local file mounted');

  const us = useUsersStore();
  if (!us.perm.player) {
    rtcStore.mediaFile = '';
    return;
  }


  let video = document.getElementById('localMediaFile') as HTMLMediaElement;
  if (!video) return;
  video.src = rtcStore.mediaFile;

  setTimeout(() => {
    //stream = video.captureStream();
    // @ts-ignore
    if (video.captureStream)
      /** @ts-ignore */
      stream = video.captureStream();

    /** @ts-ignore */
    else if (video.mozCaptureStream)
      /** @ts-ignore */
      stream = video.mozCaptureStream();
    else {
      useBasicToast().message.type='success';
      useBasicToast().message.value='This browser doesn\'t support file playback';

      // rtcStore.mediaFile = '';
      return;
    }
    stream.addEventListener('inactive', (event:any) => {
      console.warn('stream end ', stream, event);
      rtcStore.mediaFile = '';
      rtcStore.pinLocalMediaFile=false;
    });

    console.log(stream);
    trackList = stream.getTracks();
    trackList.forEach(a => {
      console.log(a);
      rtcRoom.playLocalVideo(a);

    });
    rtcStore.setVideoElementSize();

    // let v=stream.getVideoTracks()[0];
    // console.log(v)
    // rtcRoom.playLocalVideo(v)
  }, 500);

  // setTimeout(() => {
  //     rtcStore.setVideoElementSize();
  // }, 2000);

});

onUnmounted(() => {

  //rtcStore.pinLocalMediaFile = false;
  if (!stream) return;
  //let vList=stream.getTracks();
  trackList.forEach(a => {
    try {
      rtcRoom.room?.localParticipant.unpublishTrack(a);
    } catch {

    }

  });
  rtcStore.mediaFile = '';
  rtcStore.setVideoElementSize();
  stream = null;
  rtcStore.getVideoSize
});
</script>

<style scoped>
.participantLocal{
  .participantVideo{
   /* flex: 100 100 auto;*/
  }
}
</style>
