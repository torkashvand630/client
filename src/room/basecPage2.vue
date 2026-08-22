<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue';
import { Splitpanes2, Pane } from '@/room/utils/splitpanes.es';
import MainToolbar from '@/room/components/toolbar/MainToolbar.vue';
import StageArea from '@/room/components/StageArea.vue';
import { useLayoutMStore } from '@/room/layout/layout.store.ts';
import { useViewport } from '@/room/composables/useViewport';

import type { SplitpanesPaneSize } from '@/room/types/pod';
import Join from "@/room/join/join.vue";
import  {useJoinStore} from 'src/room/join/joinStore.ts'
import initRoom from "@/room/plugins/initRoom.ts";
import {joinRoom} from "@/room/join/joinRoom.ts";
import {useLocalStore} from "@/stores/localStore.ts";
import RtcHiddenPanel from "@/room/webrtc/rtcHiddenPanel.vue";
import DrawerPod from "@/room/components/drawerPod.vue";
import ChatDropDown from "@/room/chat/chatDropDown.vue";
import Setting from "@/room/settings/setting.vue";
import MySide from "@/room/components/mySide.vue";
import QuizDrawer from "@/room/quiz/quizDrawer.vue";

const layout = useLayoutMStore();
const { isMobile } = useViewport();
const localStore = useLocalStore();
const joinStore=useJoinStore();
console.log("hh")
//initApp.init()
initRoom.init();
joinRoom.initJoinPanel();
if (!layout.podCount) layout.bootstrapDefaultLayout();
watch(isMobile, (value) => layout.setCompact(value), { immediate: true });

const maximizedPod = computed(() => layout.maximizedPod);
const onRootResized = (panes: SplitpanesPaneSize[]) => layout.applyRootSizes(panes);


onMounted(() => {
  // console.error('onMounted basicpage2')
  // console.log(layout);
  // if(webrtcHiddenRef.value){
  //   useLayoutStore().webrtcHiddenRef = webrtcHiddenRef.value;
  // }
  // useLayoutStore().rtcRef = webrtcHiddenRef.value;
  // console.log(layout);
});
//useActivitySimulator()
</script>

<template>
  <join v-if="joinStore.showJoinPanel"></join>
  <div v-else  >
    <div class="flex h-screen min-h-0 flex-col layout-container">

      <quiz-drawer/>
      <MainToolbar />
      <drawer-pod/>
      <chat-drop-down />
      <rtc-hidden-panel/>
      <main class="relative min-h-0 flex-1 p-1 !pt-1.5  ">
        <Splitpanes2
            :rtl="localStore.isRtl"
            class="app-splitpanes"
            :horizontal="layout.compact"
            :push-other-panes="false"

        >
          <Pane
              v-if="layout.showSide"
              :size="layout.sideSize"
              :min-size="10"
              :max-size="90"
          >
            <my-side/>
          </Pane>
          <Pane :size="layout.showSide ? layout.stageSize : 100" :min-size="10">
            <StageArea />
          </Pane>


        </Splitpanes2>
      </main>
      <setting/>
    </div>
  </div>
</template>
