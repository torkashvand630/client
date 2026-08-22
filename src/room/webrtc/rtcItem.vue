<template>
  <div v-if="!props.item"/>
  <div ref="myRef" v-else
       :class="['participant participantPin_' + props.item.isPin , {'itemAudioOnly' : (!props.item.videoTrack && rtcStore.hideAudioOnlyItem) || props.item.hidden } ]"
       :style="{width:props.item.w + 'px' , height: + props.item.h+'px' , order:props.item.order }">
    <div class="participantItem">

      <video :id="'video-' + props.item.id" ref="videoElement" autoplay playsinline
             :class="['participantVideo', { 'audioOnly': !props.item.videoTrack } , { 'videoMediaFile': props.item.isMediaFile }]"
             :style="{width:props.item.cssWidth + 'px' , height: + props.item.cssHeight+'px' }"

      />
      <audio v-if="!props.item.isLocal" :id="'audio-' + props.item.id" :muted="rtcStore.muted" ref="audioElement"/>
      <div v-if="props.item.reaction" style="text-align: center;position: absolute;top:10px">
        <UButton size="sm" style="height: 33px;width: 33px ; padding: 6px" class="rounded-full">
          <user-reaction-icon :size="22" :reaction="props.item.reaction" />
        </UButton>
      </div>

      <div class="rtcUserInfo">
        <div :id="'name-' + props.item.id" class="rtcUserInfoInto" style="font-size: 10px;">

          <icon-mic v-if="props.item?.audioTrack" style="font-size: 18px;padding-inline-end: 5px"/>
          <icon-mic-off v-else style="font-size: 18px;padding-inline-end: 5px"/>

          <span @click="userClick" class="rtcUserName" >
            {{  props.item.w > 90 ? props.item.name : '..'   }}
          </span>

          <UButton v-if="props.item.videoTrack" :color="props.item.isPin ? 'info' : '' " variant="ghost" small :icon="piIcon('bookmark')" @click="pinBtnClick" />
        </div>


      </div>
    </div>
  </div>
</template>


<script setup lang="ts">
import { piIcon } from "src/ui/icons";
import {useRtcStore} from 'src/room/webrtc/rtcStore';
import {reactive, ref} from 'vue';
import {onMounted} from 'vue';
import {TmpUser} from 'src/room/webrtc/tmpUser';
import type {AudioTrack, VideoTrack} from 'livekit-client';
import {onUnmounted} from 'vue';
import userManager from 'src/room/users/userManager.ts';


import IconHand from "src/assets/icon/iconHand.vue";
import IconMic from "src/assets/icon/iconMic.vue";
import IconMicOff from "src/assets/icon/IconMicOff.vue";
import UserReactionIcon from "@/room/components/toolbar/userReaction/userReactionIcon.vue";

const myRef = ref()
const rtcStore = useRtcStore();
const props = defineProps({item: TmpUser});
console.log(props.item?.id);
const videoElement = ref<HTMLMediaElement | null>(null);
const audioElement = ref<HTMLMediaElement | null>(null);

//const Ratio=(props.item.videoWidth || 1) / (props.item.videoHeight || 1)


function pinBtnClick() {
  if (rtcStore.pinUser) {
    rtcStore.pinUser.isPin = false
   // rtcStore.unPinBoxRef && rtcStore.pinUser?.ref && rtcStore.unPinBoxRef.insertBefore(rtcStore.pinUser?.ref , rtcStore.unPinBoxRef.firstChild)
  }
  if(rtcStore.pinLocalMediaFile){
   // rtcStore.unPinBoxRef && rtcStore.localFileRef && rtcStore.unPinBoxRef.appendChild(rtcStore.localFileRef)
    rtcStore.pinLocalMediaFile=false;
  }
  let u = props.item;
  if (!u) return;
  if (u.id == rtcStore.pinUser?.id) {
    u.isPin = false;
    // rtcStore.unPinBoxRef && rtcStore.unPinBoxRef.appendChild(myRef.value)
   // rtcStore.unPinBoxRef && rtcStore.unPinBoxRef.insertBefore(myRef.value, rtcStore.unPinBoxRef.firstChild);
    rtcStore.pinUser = null;



    rtcStore.getVideoSize

    return;
  }
  u.isPin = true;
  rtcStore.pinUser = u
 // rtcStore.pinBoxRef && rtcStore.pinBoxRef.appendChild(myRef.value)
  rtcStore.getVideoSize
}

function userClick() {
  if (!props.item) return;
  let id = props.item.id.replace('mediaFile', '');
  userManager.userClick(id)
}

onMounted(() => {
  console.warn('user mounted ', props.item?.name);
  let u = props.item;
  if (!u) return;

  console.log('rtc item mount');

  if (videoElement.value) {
    u.videoElement = videoElement.value;
    if (u.videoTrack) u.videoTrack.attach(<HTMLMediaElement>u.videoElement);
  }
  if (audioElement.value) {
    u.audioElement = audioElement.value;
    if (u.audioTrack) u.audioTrack.attach(<HTMLMediaElement>u.audioElement);
  }
  console.log(u);
  useRtcStore().getVideoSize
  //handler.addStream(props.item.id)
});
onUnmounted(() => {
  console.warn('user onUnmounted ', props.item?.name);

  if (props.item?.audioTrack) props.item.audioTrack.detach();
  if (props.item?.videoTrack) props.item.videoTrack.detach();
  // try {
  //   rtcStore.unPinBoxRef && props.item?.ref && rtcStore.unPinBoxRef.removeChild(props.item.ref)
  // }catch(e){
  //   console.log(e);
  // }
  // try {
  //   rtcStore.pinBoxRef && props.item?.ref && rtcStore.pinBoxRef.removeChild(props.item.ref)
  // }catch(e){
  //   console.log(e);
  // }

 // rtcStore.pinBoxRef  && myRef &&  rtcStore.pinBoxRef.removeChild(myRef.value)
  useRtcStore().getVideoSize
  //props.item.audioTrack.detach();
});
</script>

<style>
.rtcUserInfoInto {
  display: flex;
  align-content: center;
  justify-content: center;
  align-items: center;
  background-color: var(--ui-color-neutral-300);
  max-height: 18px;
  flex-direction: row;
  padding: 0 4px;
  border-radius: 8px;
  margin-bottom: 4px;
  opacity: 1;
  color: var(--ui-text-muted);
}

/* Icons are now inline SVGs (Nuxt UI `UIcon`) rather than PrimeIcons fonts. */
.rtcUserInfoInto :where(svg) {
  padding: 0;
  margin: 0;
  width: 11px;
  height: 11px;
}

.rtcUserInfoInto button {
  padding: 0;
  padding-top: 3px;
  margin: 0;
  width: 18px;
  height: 18px !important;
  padding-inline-end: 0;
  padding-inline-start: 5px;
}

.dark .rtcUserInfoInto {
  background-color: var(--ui-color-neutral-950);
}

.participantVideo {
  /* position: absolute; */
  left: 0;
  top: 0;
  overflow: auto;
  max-width: 100%;
  max-height: 100%;

  /*  flex: 100 100 auto;*/
  /*width: 100%;*/
  /*  height: 100%;*/

  object-fit: cover;
  /*aspect-ratio: 1;*/
  user-select: none;
  border-radius: 5px;
}

.audioOnly {
  background-image: url(/public/img/person.svg);
  background-size: contain;
  background-position: center;
  background-repeat: no-repeat;
  flex: 100 100 auto;
}

.videoMediaFile{
  object-fit: contain!important;
}

.participantItem {
  display: flex;
  background-color: var(--ui-color-neutral-100);
  /* width: 100%; */
  border-radius: 4px;
  /*border: 1px solid rgb(139 134 134);*/
  overflow: hidden;
  flex-direction: column;
/*  justify-content: space-between;*/
  justify-content: center;
  align-items: center;
  max-height: 100%;
  max-width: 100%;
  margin: auto;
  height: 100%;
}

.dark .participantItem {
  background-color: var(--ui-color-neutral-950);
}
.dark.darkness .participantItem {
  background-color: var(--ui-color-neutral-900);
}
.participantPin_true {
  .participantVideo {
    flex: 100 100 auto;
  }

  .pinIcon {
    rotate: 45deg;
    margin-top: 2px;
  }

  .participantItem {

  }
}

  .rtcUserName {
    max-width: 80%;
    overflow: hidden;
    cursor: pointer;
    max-height: 30px;
    text-wrap-mode: nowrap;
    text-box-trim: trim-end;
    unicode-bidi: plaintext;
}


.rtcUserInfo {
  position: absolute;
  font-size: 10px;
  bottom: 0;
  max-width: 100%;

}

</style>
