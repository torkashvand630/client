<template>
  <MeetList :OwnerID="userStore.user.ID" title="yourMeetList" />
</template>

<script setup>
import MeetList from "src/dash/com/MeetList.vue";
import {useDashUserStore} from "src/dash/stores/dashUser.js";
const userStore = useDashUserStore();
</script>

<style scoped></style>
