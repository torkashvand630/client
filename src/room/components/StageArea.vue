<script setup lang="ts">
import { computed } from 'vue';
//import { Splitpanes, Pane } from 'splitpanes';
import { Splitpanes2, Pane } from '@/room/utils/splitpanes.es.js';
import ZonePlaceholder from './ZonePlaceholder.vue';
import { useLayoutMStore } from '@/room/layout/layout.store.ts';
import type { SplitpanesPaneSize } from '@/room/types/pod.ts';
import SelectPod from "@/room/components/selectPod.vue";
import {useLocalStore} from "@/stores/localStore.ts";
import StagePanel from "@/room/components/stagePanel.vue";
import {ref} from "vue";
import {vResizeObserver} from '@vueuse/components'

const localStore = useLocalStore();
const ls = useLayoutMStore();

/** On narrow viewports the stage always stacks. */
// const horizontal = ref(false)// computed(() => ls.compact || ls.stageHorizontal);
// const horizontal_1 =   computed(() => horizontal.value || ls.stageHorizontal);
//const pods = computed(() => layout.stagePods);
 const pods = computed(() => ls.getStagePods);
const onResized = (panes: SplitpanesPaneSize[]) => ls.applyZoneSizes('stage', panes);
function ffff(panes : any){
  console.log(panes);
}

function onResizeObserverBox(entries: any) {
  const [entry] = entries
  const {width, height} = entry.contentRect
  console.log("stage area resize ", width, height);
  if(height > width){
    ls.stageHorizontal = true

  }else {
    ls.stageHorizontal = false

  }

}
</script>

<template>
  <div v-resize-observer="onResizeObserverBox" class="resizer h-full min-h-0 w-full">
    <splitpanes2
      v-if="ls.getStagePods.length"
      :rtl="localStore.isRtl"
      class="app-splitpanes"
      :horizontal="ls.stageHorizontal"
      :push-other-panes="false"
      @resized="onResized"
    >
      <Pane   size="70"   :min-size="12">
        <select-pod :pod="ls.mainPod" zone="main" />
      </Pane>
      <Pane v-if="ls.stagePods.length" size="30"  >
        <stage-panel/>
      </Pane>
    </splitpanes2>

    <ZonePlaceholder v-else zone="stage" />
  </div>
</template>
