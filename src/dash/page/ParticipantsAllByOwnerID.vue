<template>
  <div class="q-pa-md">
    <ParticipantList Status="all" MeetID="0" :PanelUserID="userID" title="AllParticipantList" />
  </div>
</template>

<script setup>

import ParticipantList from 'src/dash/com/ParticipantList.vue';
import {useDashUserStore} from "src/dash/stores/dashUser.js";
const userStore = useDashUserStore();
let userID = userStore.user.ID;
</script>

<style scoped></style>
