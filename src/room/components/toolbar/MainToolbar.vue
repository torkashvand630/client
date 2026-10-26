<script setup lang="ts">

//import { useRoom } from '@/room/composables/useRoom.ts'
import {useUsersStore} from "@/room/users/usersStore.ts";

import ActionMenu from "@/room/components/toolbar/actionMenu.vue";

import RtcToolbar from "@/room/webrtc/rtcToolbar.vue";
import StageMenuBtn from "@/room/components/toolbar/stageMenuBtn.vue";
import ToolbarMainSection from "@/room/components/toolbar/ToolbarMainSection.vue";
import MeetTitle from "@/room/components/toolbar/meetTitle.vue";

//const { meeting, attendees, chat, layout, leave, endMeeting } = useRoom()

</script>

<template>
  <div v-if="!useUsersStore().me.IsRecorder" class="topbar   !ps-2.5">
    <div class="topbar-container">
      <toolbar-main-section/>
      <stage-menu-btn />
      <rtc-toolbar />
      <meet-title/>
      <action-menu />
    </div>
  </div>

</template>
