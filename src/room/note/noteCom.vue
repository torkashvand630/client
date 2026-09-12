<script setup lang="ts">
import PodMenu from "@/room/components/podMenu.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";

import {useLocalStore} from "@/stores/localStore.ts";

const t = useLocalStore().get;
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
</script>

<template>
  <div class="box">
          <div class="boxHeader">
            {{t('notes')}}
            <pod-menu :pod="pod" :zone="zone"/>
          </div>
    <div class="boxBody" style="align-items: center">
      notes
    </div>
  </div>
</template>

<style scoped>

</style>