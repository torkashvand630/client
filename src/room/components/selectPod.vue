<script setup lang="ts">
import type {PodInstance, PodZone} from "@/room/types/pod.ts";

import EmptyPodPanel from "@/room/components/EmptyPodPanel.vue";

import type {Component} from "vue";
import chat from 'src/room/chat/chats.vue'
import users from "../users/users.vue";
import webrtcWraper from "../webrtc/webrtcWraper.vue";
import type {PodType} from "@/room/types/pod.ts";
import file from '@/room/file/file/file.vue'
import  wb from 'src/room/simpleWb/wb.vue'
import officeFile from "@/room/file/office/officeFile.vue";
import quiz from "src/room/quiz/quiz.vue"
import diagramCom from "../diagram/diagramCom.vue";
import playerComponent from "../player/playerComponent.vue";
import screenShare from "src/room/panelManager/screenShare.vue"


const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);


const podComponents: Record<PodType, Component> = {
  empty: EmptyPodPanel,
  whiteboard: wb,
  video: webrtcWraper,
  files: file,
  links: EmptyPodPanel,
  notes: EmptyPodPanel,
  poll: quiz,
  qa: EmptyPodPanel,
  chat: chat,
  attendees: users,
  officeLibre: officeFile,
  diagram: diagramCom,
  officeOnly: EmptyPodPanel,
  screen: screenShare,
  player: playerComponent,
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