<template>

  <UButton variant="ghost" color="neutral"  @click="mutedToggle" aria-haspopup="true"  >
    <icon-volume-off v-if="rtcStore.muted" />
    <icon-volume v-else />

  </UButton>
</template>

<script setup lang="ts">
import { piIcon } from "@/ui/icons.ts";
import { useRtcStore } from '@/room/webrtc/rtcStore.ts';

import IconVolume from "@/assets/icon/iconVolume.vue";
import IconVolumeOff from "@/assets/icon/iconVolumeOff.vue";

const rtcStore = useRtcStore();

function mutedToggle(){
  rtcStore.muted = !rtcStore.muted
}
</script>

<style scoped>

</style>
