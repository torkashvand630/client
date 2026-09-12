<script setup lang="ts">
import PodMenu from "@/room/components/podMenu.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";

import { onMounted } from 'vue';
import { usePlayerStore } from 'src/room/player/playerStore';

const playerStore = usePlayerStore();
import { useLocalStore } from 'src/stores/localStore';
const t = useLocalStore().get;
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
onMounted(() => {});
</script>

<template>
  <div class="box">
    <div class="boxHeader">
      {{t('player')}}
      <span v-if="playerStore.model.following">
        {{ t('playerAdmin') + playerStore.model.adminName }}
      </span>
      <pod-menu :pod="pod" :zone="zone"/>
    </div>
    <div class="boxBody" style="align-items: center">
          <video id="my-video" class="video-js"
                 controls
                 preload="auto"
                 style="width: 100%;height: 100%"   >

          </video>

    </div>
  </div>
</template>

<style scoped>

</style>