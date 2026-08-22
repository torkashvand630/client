<template>
  <div style="height: 100%;width: 100%; display: flex;align-items: center;justify-content: center">
    <screen-share v-if="panelStore.activePanel == PanelType.ScreenShare" />
    <test-player />

<!--    <keep-alive >-->
<!--      wb-->
<!--&lt;!&ndash;      <whiteboard :style="panelStore.activePanel == PanelType.WB ? '' : 'display:none'"></whiteboard>&ndash;&gt;-->
<!--    </keep-alive>-->
    <!--  <KeepAlive>-->
    <!--  <ProfessionalWhiteboard-->
    <!--    :style=" usePanelStore().activePanel==ActivePanelType.ProfessionalWhiteboard ? '' : 'display:none'"-->
    <!--  ></ProfessionalWhiteboard>-->
    <!--  </KeepAlive>-->

    <div v-if="panelStore.activePanel == PanelType.DesktopStreaming" class="box">
      <iframe :src="useDesktopStreamingStore().model.url+'&forceReloadNum='+useDesktopStreamingStore().forceReloadNum" allow="clipboard-read; clipboard-write; autoplay"
              style="width: 100%; height: 100%;border: 0;"> </iframe>
    </div>
    <div v-if="panelStore.activePanel == PanelType.Diagram" class="box">
      <iframe id="diagramIframe" :src="useDiagramStore().getUrl" allow="clipboard-read; clipboard-write; autoplay"
              style="width: 100%; height: 100%;border: 0;"> </iframe>
    </div>
    <div v-if="panelStore.activePanel == PanelType.Office" class="box">
      <!--    <iframe :src="office.officeFileDto.officeUrl+useSettingsStore().meetID+'_'+office.officeFileDto.activeFileName"-->
      <!--    style="width: 100% ; height: 100%">-->
      <!--    </iframe>-->
      <iframe :src="office.getUrl" style="width: 100%; height: 100%; border: none"> </iframe>
    </div>
  </div>

<!--  <chat v-if="layoutStore.chatForceMobileShow && usePanelStore().activePanel==ActivePanelType.Conference"></chat>-->
  <!--  <webrtc v-if="usePanelStore().activePanel=='conference'"/>-->
</template>

<script setup lang="ts">
import { usePanelStore } from 'src/room/panelManager/panelStore';
import ScreenShare from 'src/room/panelManager/screenShare.vue';
import { PanelType } from 'src/model/messaging_pb';
import { useOfficeFileStore } from '@/room/file/office/officeFileStore';
import testPlayer from 'src/room/player/testplayer.vue';
import { useDesktopStreamingStore } from 'src/room/desktopStreaming/DesktopStreamingStore';
import {useLayoutStore} from 'src/room/layout/layoutStore.ts';
//import Whiteboard from "src/room/whiteboard/whiteboard.vue";
import {useDiagramStore} from "src/room/diagram/diagramStore.ts";

const office = useOfficeFileStore();
const layoutStore = useLayoutStore();
const panelStore = usePanelStore();
</script>

<style scoped></style>
