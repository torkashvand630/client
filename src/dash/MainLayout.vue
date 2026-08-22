<script setup lang="ts">

import DashHeader from "src/dash/com/dashHeader.vue";
import DashSideBar from "src/dash/com/dashSideBar.vue";
</script>

<template>
  <div style="display: flex;flex-direction: column ;gap: 10px">
    <dash-header/>
    <div style="display: flex;flex-direction: row;gap: 10px ;height: 100vh">
      <dash-side-bar/>
      <div class="dashBox" style="height: 100vh;flex: 1;">
        <router-view />
      </div>
    </div>

  </div>

</template>

<style scoped>

</style>
