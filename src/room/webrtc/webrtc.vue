<template>
  <div ref="myRef"   v-resize-observer="onResizeObserverBox" class="  rtcBox resizer">

    <div id="localMediaFake" style="display: none">
      <template  v-if="rs.mediaFile!='' && us.perm.player && useJoinStore().connectionState.wsConnected">
        <Teleport :to=" rs.mediaFile=='' ? '#videosBox' : rs.pinLocalMediaFile && rs.mediaFile!='' ?  '#pinBoxRef' : '#videosBox' ">
          <media-file />
        </Teleport>
      </template>
    </div>

    <splitpanes2 :rtl="localStore.isRtl" :horizontal="rs.boxHeight > rs.boxWidth">
      <pane :size="rs.getPinBoxSize " :class="'rtcPinBox_' + rs.getPinBoxSize ">
        <div   id="pinBoxRef" v-resize-observer="onResizeObserverPinBox"
             :class=" ' w-full h-full !p-1 resizer '    ">

        </div>
      </pane>
      <pane :size="rs.getUnPinBoxSize">
        <div  v-resize-observer="onResizeObserver" id="videosBox"
             class="boxBody videosBox resizer !p-1">

          <template v-for="[a, peer  ] in rs.getSortedUsers" :key="peer.id">
            <template v-if="(peer.videoTrack || peer.audioTrack)">
              <Teleport :to="peer.isPin ?  '#pinBoxRef' : '#videosBox' ">
                <rtc-item :item="peer as TmpUser"/>
              </Teleport>
            </template>
          </template>

<!--          <Teleport :to="rs.pinLocalMediaFile && rs.mediaFile!='' ?  '#pinBoxRef' : '#videosBox' ">-->


        </div>

      </pane>
    </splitpanes2>

  </div>

</template>

<script setup lang="ts">
import {useRtcStore} from 'src/room/webrtc/rtcStore';
import RtcItem from 'src/room/webrtc/rtcItem.vue';
import {useUsersStore} from 'src/room/users/usersStore';
import {useSettingsStore} from 'src/room/settings/settingsStore';
import {onMounted, onUnmounted, ref, useTemplateRef} from 'vue';
import {useJoinStore} from 'src/room/join/joinStore';
import appData from 'src/plugins/appData';
import {useLocalStore} from 'src/stores/localStore';

import MediaFile from 'src/room/webrtc/mediaFile.vue';


import {useLayoutStore} from "src/room/layout/layoutStore.ts";
import {useResizeObserver} from '@vueuse/core'
import {vResizeObserver} from '@vueuse/components'
import {TmpUser} from "src/room/webrtc/tmpUser.ts";
import {Pane, Splitpanes2} from "src/room/plugins/splitpanes.es";
import IconArrow from "@/assets/icon/iconArrow.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import {debounce} from '../utils/format.ts'

const myRef = ref()
const localStore = useLocalStore();

const rs = useRtcStore();
const t = useLocalStore().get;
const us = useUsersStore();
const ls = useLayoutStore();

function doResizeObserver(): void {
  rs.getVideoSize
}

function onResizeObserver(entries: any) {
  const [entry] = entries
  const {width, height} = entry.contentRect
  // console.log("resize  ",width, height)
  rs.containerHeight = height;
  rs.containerWidth = width;
  debounce(doResizeObserver, 1000)
  rs.getVideoSize
}

function onResizeObserverPinBox(entries: any) {
  const [entry] = entries
  const {width, height} = entry.contentRect
  console.log("resize  ", width, height)
  rs.pinBoxHeight = height;
  rs.pinBoxWidth = width;
  rs.getVideoSize
}

function onResizeObserverBox(entries: any) {
  const [entry] = entries
  const {width, height} = entry.contentRect
  console.log("resize box ", width, height)
  rs.boxHeight = height;
  rs.boxWidth = width;
  //rs.getVideoSize
}

function onResize(size: any) {

  rs.containerHeight = size.height;
  rs.containerWidth = size.width;
  rs.getVideoSize

}

onMounted(() => {
  //console.error('mounted webrtc');
  useLayoutMStore().rtcRef = myRef.value

  console.log(" rtc Component mounted.")
  console.log("6")
  setTimeout(() => {
    rs.setVideoElementSize();
  }, 1000);
});
onUnmounted(() => {
  //console.error('onUnmounted webrtc');
});
</script>
<style module>
.red {
  color: red;
}
</style>
<style>
.toolbar {
  height: 30px;
}
</style>
<style scoped>
.rtcBox{
  flex: 1;
  height: 100%;
  display: flex;
  overflow: hidden;
}
.boxHeader {
  padding: 0;
}

.itemAudioOnly {
  display: none !important;
}

.q-btn--round {
  min-height: 2.5em;
}

.participant {
  position: relative;
  padding: 2px 2px 1px 1px;
  margin: 0;
  border-radius: 7px;
  /* border: 1px solid rgb(82 73 73);*/
  overflow: hidden;
  aspect-ratio: 1;
  max-height: 100%;

  float: left;

  align-items: center;
  align-content: center;

  justify-content: center;

}

.participant {

  /*  transition:
      width 0.3s,
      height 0.3s*/
}

.videosBox {
  display: flex;
  /* grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); */
  /* grid-template-columns: repeat(2, 1fr); */
  gap: 0px;
  /*    justify-content: center;
      align-content: center;*/
  justify-content: center;
  align-content: center;
  height: 100%;
  text-align: center;
  max-height: 100%;

  overflow: hidden;
  justify-items: stretch;
  align-items: center;
  flex-wrap: wrap;
   flex-direction: row-reverse;
}

.videosItem {
  display: flex;
  max-height: 100%;
  max-width: 100%;
  height: 100%;
  overflow: overlay;
  padding: 4px;
  /* background-color: aliceblue; */
  justify-content: center;
}

</style>
<style lang="scss">
.defIcon {
  color: black;
}

.activeIcon {
  color: red;
}

.body--dark {
  .defIcon {
    color: white;
  }

  .activeIcon {
    color: red;
  }
}

.rtcHeader {
  display: flex;
  justify-content: center;
}

.pinBoxRefNull {
  display: none;
  height: 0 !important;
  width: 0 !important;
}

.pinBoxRefNull + div {
  display: none !important;
}

.rtcPinBox_0 {
  display: none;
  height: 0 !important;
  width: 0 !important;
}

.rtcPinBox_0 + div {
  display: none !important;
}

.rtcPinBox_100 + div {
  display: none !important;
}
.rtcBox .splitpanes--vertical .splitpanes__pane {
  transition: none!important;

}
.rtcBox .splitpanes--horizontal .splitpanes__pane {
  transition: none!important;
}
</style>
