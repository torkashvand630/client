<script setup lang="ts">
import { computed } from 'vue';
//import { Splitpanes, Pane } from 'splitpanes';
import { Splitpanes2, Pane } from '@/room/utils/splitpanes.es.js';
import ZonePlaceholder from './ZonePlaceholder.vue';
import { useLayoutMStore } from '@/room/layout/layout.store.ts';
import type { SplitpanesPaneSize } from '@/room/types/pod.ts';
import SelectPod from "@/room/components/selectPod.vue";
import {useLocalStore} from "@/stores/localStore.ts";
import {vResizeObserver} from '@vueuse/components'

const localStore = useLocalStore();
const ls = useLayoutMStore();
const pods = computed(() => ls.stagePods);

function onResizeObserverBox(entries: any) {
  const [entry] = entries
  const {width, height} = entry.contentRect
  console.log("stage panel resize ", width, height)
  ls.panelStage.w=width;
  ls.panelStage.h = height;
  // wbService.onResize()
  //manager.setPanel()
  //rs.getVideoSize
}
</script>

<template>
  <div v-resize-observer="onResizeObserverBox" class="resizer h-full min-h-0 w-full">

    <template v-if="ls.stagePods.length">

      <Splitpanes2 v-if="pods.length"      :rtl="localStore.isRtl" class="app-splitpanes" :push-other-panes="false"  >
        <Pane v-for="list in ls.calStagePanelSet"    :min-size="10" >
          <Splitpanes2    horizontal  class="app-splitpanes" :push-other-panes="false"  >
            <Pane v-for="pod in list" :key="pod.id"  :min-size="10">
              <select-pod :pod="pod" zone="stage" />
            </Pane>
          </Splitpanes2>

        </Pane>

      </Splitpanes2>
    </template>
  </div>
</template>

<style scoped>

</style>