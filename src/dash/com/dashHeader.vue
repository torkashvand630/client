<script setup lang="ts">

import ConfigBtn from "src/components/configBtn.vue";
import SelectLang from "src/ui/selectLang.vue";
import {useDashStore} from "src/dash/stores/dashStore.ts";
import UserDropDown from "src/dash/com/userDropDown.vue";
import {piIcon} from "src/ui/icons";

const dashStore=useDashStore()
const barsIcon = piIcon('bars');
</script>

<template>
<div class="topbar">
  <div class="topbar-container">

    <UButton class="toggleSideBar rounded-full" variant="ghost" color="neutral" :icon="barsIcon"
             :aria-label="'menu'" @click="dashStore.toggleSideBar=!dashStore.toggleSideBar" />
    <UButton class="DrawerBtn rounded-full" variant="ghost" color="neutral" :icon="barsIcon"
             :aria-label="'menu'" @click="dashStore.Drawer=!dashStore.Drawer" />

    <div style="display: flex">
      <config-btn />
      <select-lang/>
    </div>
    <user-drop-down/>
  </div>

</div>
</template>

<style scoped>

</style>
