<script setup lang="ts">
import PodMenu from "@/room/components/podMenu.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import {useDiagramStore} from "@/room/diagram/diagramStore.ts";

const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
</script>

<template>
    <div class="box">
      <div class="boxHeader">
        <span>diagram</span>
        <pod-menu :pod="pod" :zone="zone"/>
      </div>
      <div class="boxBody" style="align-items: center">
        <iframe id="diagramIframe" :src="useDiagramStore().getUrl" allow="clipboard-read; clipboard-write; autoplay"
                style="width: 100%; height: 100%;border: 0;"> </iframe>
      </div>
    </div>
</template>

<style scoped>

</style>