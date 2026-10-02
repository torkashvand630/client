<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import { Splitpanes2, Pane } from '@/room/utils/splitpanes.es.js';
import ZonePlaceholder from './ZonePlaceholder.vue';
import { useLayoutMStore } from '@/room/layout/layout.store.ts';
import type { SplitpanesPaneSize } from '@/room/types/pod.ts';
import SelectPod from "@/room/components/selectPod.vue";
import {useLocalStore} from "@/stores/localStore.ts";
import {vResizeObserver} from '@vueuse/components'


const ls = useLayoutMStore();
const localStore = useLocalStore();
/** Wide screens → the side column stacks its pods vertically. */
const horizontal = computed(() => !ls.compact);
const pods = computed(() => ls.sidePods);
//const split = computed(() =>  Math.floor(ls.sidePods.length / ls.panelSide.cols));
// watch(split, (newValue, oldValue) => {
//   //console.error('split', oldValue , newValue);
// });
watch(ls.sidePods, (newValue, oldValue) => {
  console.log('pods', oldValue.length , newValue.length);
});
const onResized = (panes: SplitpanesPaneSize[]) => ls.applyZoneSizes('side', panes);

function onResizeObserverBox(entries: any) {
  const [entry] = entries
  const {width, height} = entry.contentRect
  console.log("side panel resize ", width, height)
  ls.panelSide.w=width;
  ls.panelSide.h = height;
 // wbService.onResize()
  //manager.setPanel()
  //rs.getVideoSize
}

</script>

<template>

  <div v-resize-observer="onResizeObserverBox" class="resizer h-full min-h-0 w-full">

    <template v-if="ls.calPanelSet.length">
      <!--      <render-pods :pod="layout.sidePods.slice(0, split)" />-->
      <!--      <render-pods :pod="layout.sidePods.slice(split)" />-->
      <Splitpanes2 v-if="pods.length"      :rtl="localStore.isRtl" class="app-splitpanes" :push-other-panes="false"  >
        <Pane v-for="list in ls.calPanelSet"    :min-size="10" >
          <Splitpanes2    horizontal  class="app-splitpanes" :push-other-panes="false"  >
            <Pane v-for="pod in list" :key="pod.id"  :min-size="10">
              <!--              <PodFrame :pod="pod" zone="side" />-->
              <select-pod :pod="pod" zone="side" />
            </Pane>
          </Splitpanes2>
          <!--          <Splitpanes2 v-if="pods.length" horizontal  class="app-splitpanes" :push-other-panes="false"  >-->
          <!--            <Pane v-for="pod in ls.sidePods.slice(0, split)" :key="pod.id" :min-size="10">-->
          <!--&lt;!&ndash;              <PodFrame :pod="pod" zone="side" />&ndash;&gt;-->
          <!--              <select-pod :pod="pod" zone="side" />-->
          <!--            </Pane>-->
          <!--          </Splitpanes2>-->
        </Pane>
        <!--        <Pane>-->
        <!--          <Splitpanes2 v-if="pods.length" horizontal  class="app-splitpanes" :push-other-panes="false"  >-->
        <!--            <Pane v-for="pod in ls.sidePods.slice(split)" :key="pod.id" :min-size="10">-->
        <!--              <select-pod :pod="pod" zone="side" />-->
        <!--            </Pane>-->
        <!--          </Splitpanes2>-->
        <!--        </Pane>-->

      </Splitpanes2>
    </template>

    <template v-else>
      <Splitpanes2 v-if="pods.length"   class="app-splitpanes"
                   :horizontal="horizontal"
                   :push-other-panes="false"
                   @resized="onResized"
      >
        <Pane v-for="pod in pods" :key="pod.id"   :min-size="10">
          <select-pod :pod="pod" zone="side" />
        </Pane>
      </Splitpanes2>

      <ZonePlaceholder v-else zone="side" />
    </template>
  </div>
</template>
