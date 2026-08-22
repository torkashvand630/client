<template>
  <div className="q-pa-md">
    <record-file-list  MeetID="0" :PanelUserID="userID" title="recordedFiles"/>
  </div>
</template>

<script setup>
import RecordFileList from "src/dash/com/recordFileList.vue";
import {useDashUserStore} from "src/dash/stores/dashUser.js";

const userStore = useDashUserStore();
let userID = userStore.user.ID;
</script>

<style scoped></style>
