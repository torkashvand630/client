<script setup lang="ts">
import { piIcon } from "@/ui/icons.ts";
import {useSettingsStore} from "@/room/settings/settingsStore.ts";
import {useLocalStore} from "@/stores/localStore.ts";
import {useControlStore} from "@/room/control/controlStore.ts";

const settingStore = useSettingsStore();
const t=useLocalStore().get
function toggle(){
  settingStore.title = t('Logout');
  settingStore.activeTab = 'control';
  settingStore.rDrawer = true;
  useControlStore().endMeetConfirm = false;
}
</script>

<template>
  <UButton variant="ghost" color="neutral" :icon="piIcon('power-off')" @click="toggle" aria-haspopup="true" class="rounded-full" />
</template>

<style scoped>

</style>
