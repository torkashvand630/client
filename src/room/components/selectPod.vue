<script setup lang="ts">
import type {PodInstance, PodZone} from "@/room/types/pod.ts";

import EmptyPodPanel from "@/room/components/EmptyPodPanel.vue";

import type {Component} from "vue";
import chat from 'src/room/chat/chats.vue'
import users from "../users/users.vue";
import webrtcWraper from "../webrtc/webrtcWraper.vue";
import type {PodType} from "@/room/types/pod.ts";
import file from '@/room/file/file/file.vue'
//import  wb from 'src/room/simpleWb/wb.vue'
import officeFile from "@/room/file/office/officeFile.vue";
import quiz from "src/room/quiz/quiz.vue"
import diagramCom from "../diagram/diagramCom.vue";
import playerComponent from "../player/playerComponent.vue";
import screenShare from "src/room/panelManager/screenShare.vue"
import officePod from "src/room/file/office/officePod.vue"
import playerPod from "src/room/player/playerPod.vue"
import noteCom from "../note/noteCom.vue";
import LinksPod from "../weblink/LinksPod.vue";
import QaPod from "../weblink/QaPod.vue";
//import wbKonva from "../konvaWb/wbKonva.vue";
import wbBody from "src/room/wb/wbBody.vue"
// import simpleNote from "../note/simpleNote.vue";
// import noteIndex from "../note/pages/noteIndex.vue";

const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);


const podComponents: Record<PodType, Component> = {
  empty: EmptyPodPanel,
  whiteboard: wbBody,
  video: webrtcWraper,
  files: file,
  links: LinksPod,
  notes: noteCom,
  poll: quiz,
  qa: QaPod,
  chat: chat,
  attendees: users,
  officeFile: officeFile,
  diagram: diagramCom,
  office: officePod,
  screen: screenShare,
  player: playerPod,
  playerFile: playerComponent,
  desktopStream: EmptyPodPanel,

}

</script>

<template>
  <component :is="podComponents[props.pod.type]" :pod="pod" :zone="zone"  />
<!--  <chat-pod2 v-if="pod.type=='chat'" :pod="pod" :zone="zone"  />-->
<!--  <attendee-pod v-else-if="pod.type=='attendees' " :pod="pod" :zone="zone" />-->
<!--  <EmptyPodPanel v-else :pod="pod" :zone="zone" />-->
</template>

<style scoped>

</style>