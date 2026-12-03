<script setup lang="ts">
import PodMenu from "@/room/components/podMenu.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import wbPage from "./wbPage.vue";
import {useWhiteboardStore} from "@/room/wb/stores/whiteboard.ts";
import {useLocalStore} from "@/stores/localStore.ts";
import {vResizeObserver} from '@vueuse/components'
import wb from "@/room/konvaWb/wb.ts";
import Toolbar from "@/room/wb/toolbar.vue";
const wbStore = useWhiteboardStore();
const t = useLocalStore().get;
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);

function onResizeObserverBox(entries: any) {
  const [entry] = entries
  const {width, height} = entry.contentRect
  console.log("resize wb box new ", width, height)
  wbStore.stageSize.height = height
  wbStore.stageSize.width = width
  wbStore.fitAllToScreen()
  //wb.gg?.fitToScreen()
 // wbService.onResize()
  //manager.setPanel()
  //rs.getVideoSize
}
</script>

<template>
  <div id="wbBox" class="box">
          <div class="boxHeader">
             <toolbar/>
            <pod-menu :pod="pod" :zone="zone"/>
          </div>
    <div class="boxBody  "  style="align-items: center">
      <div class="wbPanel resizer" v-resize-observer="onResizeObserverBox">
        <wb-page/>
      </div>

    </div>
  </div>
</template>

<style >
.wbPanel{
  direction: ltr!important;
  height: 100%;
  width: 100%;
}
header#whiteboard-toolbar {
  position: absolute;
}
aside#whiteboard-minimap {
  position: absolute;
}
aside#property-panel {
  position: absolute;
}
</style>