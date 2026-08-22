<template>
  <div class="q-pa-md">
    <connection-list Status="join" MeetID="0" :PanelUserID="userID" title="connectionsOnline" />
  </div>
</template>

<script setup>
import ConnectionList from 'src/dash/com/connectionList.vue';
import {useDashUserStore} from "src/dash/stores/dashUser.js";
const userStore = useDashUserStore();
let userID = userStore.user.ID;
</script>

<style scoped></style>
