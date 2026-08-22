<script setup lang="ts">
import fullscreen from "@/room/components/fullScreen/fullscreen.ts";
import {useSettingsStore} from "@/room/settings/settingsStore.ts";


import {useLocalStore} from "@/stores/localStore.ts";

import IconMax from "@/assets/icon/iconMax.vue";
const setStore=useSettingsStore()
const  t= useLocalStore().get
</script>

<template>
  <UTooltip :text="t('full_screen')"><UButton variant="ghost" color="neutral" size="sm" style="  padding: 3px" @click="fullscreen.toggle('body')" aria-haspopup="true">

    <icon-max />
<!--    <Icon  v-if="setStore.fullScreen" icon="tabler:face-id-error" width="24" height="24" />-->
<!--    <Icon v-else icon="tabler:border-corners" width="24" height="24" />-->

<!--    <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor">-->
<!--      <path-->
<!--          :d="setStore.fullScreen ? symRoundedFullscreenExit  : symRoundedFullscreen " />-->
<!--    </svg>-->
  </UButton></UTooltip>
</template>

<style scoped>

</style>
