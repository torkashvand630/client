<script setup lang="ts">


import raiseHand from '@/room/components/toolbar/raiseHand/raiseHand.ts';
import { useUsersStore } from '@/room/users/usersStore.ts';
import { useLocalStore } from '@/stores/localStore.ts';

import panelManager from "@/room/panelManager/panelManager.ts";
import IconHand from "@/assets/icon/iconHand.vue";

const us = useUsersStore();
const t = useLocalStore().get;
</script>

<template>
  <UTooltip :text="t('raise_hand')"><UButton variant="ghost" color="neutral" size="sm" style=" padding: 3px" @click="raiseHand.iconClick()" aria-haspopup="true">
    <icon-hand :color="us.raiseHandColor=='' ? 'currentColor' : us.raiseHandColor" />

<!--    <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" :fill="us.raiseHandColor=='' ? 'currentColor' : us.raiseHandColor"><path :d="symRoundedPanTool"/></svg>-->

  </UButton></UTooltip>

</template>

<style scoped>

</style>
