<script setup lang="ts">
import {useSettingsStore} from "src/room/settings/settingsStore.ts";
import {useLocalStore} from "src/stores/localStore.ts";
import UserManager from "src/room/users/userManager.vue";
import File from "@/room/file/file/file.vue";
//import List from "src/room/file/list.vue";
import OfficeFile from "@/room/file/office/officeFile.vue";
import PlayerComponent from "src/room/player/playerComponent.vue";
import ControlVue from "src/room/control/controlVue.vue";
import RtcConfig from "src/room/settings/rtcConfig.vue";
import Record from "src/room/record/record.vue";

const setStore = useSettingsStore()
const localStore = useLocalStore()

</script>

<template>
  <USlideover
      v-model:open="setStore.rDrawer"
      :title="setStore.title"
      :side="localStore.isRtl ? 'left' : 'right'"
      :ui="{ content: 'w-[520px] z-10 max-w-full' }"
  >
    <template #body>
      <user-manager v-if="setStore.activeTab=='userManager'"/>
      <file v-if="setStore.activeTab=='file'"/>
      <office-file v-if="setStore.activeTab=='office'"/>
      <player-component v-if="setStore.activeTab=='player' " />
      <control-vue v-if="setStore.activeTab=='control' " />
      <rtc-config v-if="setStore.activeTab=='rtcConfig' " />
      <record v-if="setStore.activeTab=='record' " />
    </template>
  </USlideover>
</template>

<style scoped>

</style>
