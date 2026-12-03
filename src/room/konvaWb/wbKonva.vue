<script setup lang="ts">
import PodMenu from "@/room/components/podMenu.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import wbApp from "./wbApp.vue";
import {useWbStore} from "@/room/konvaWb/wbStore.ts";
const wbStore = useWbStore();

import {useLocalStore} from "@/stores/localStore.ts";

import {vResizeObserver} from '@vueuse/components'
import wb from "@/room/konvaWb/wb.ts";
const t = useLocalStore().get;
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);

function onResizeObserverBox(entries: any) {
  const [entry] = entries
  const {width, height} = entry.contentRect
  console.log("resize wb box ", width, height)
  wbStore.boardHeight = height
  wbStore.boardWidth = width
  wb.gg?.fitToScreen()
 // wbService.onResize()
  //manager.setPanel()
  //rs.getVideoSize
}
</script>

<template>
  <div class="box">
          <div class="boxHeader">
            {{t('diagram')}}
            <pod-menu :pod="pod" :zone="zone"/>
          </div>
    <div class="boxBody wbPanel resizer" v-resize-observer="onResizeObserverBox" style="align-items: center">
      <wb-app/>
    </div>
  </div>
</template>

<style scoped>
.wbPanel{
  direction: ltr!important;
}
</style>