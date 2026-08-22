<script setup lang="ts">
import {type Component, computed} from 'vue';

import EmptyPodPanel from './EmptyPodPanel.vue';
import { useLayoutMStore } from '@/room/layout/layout.store.ts';
import { getPodMeta } from '@/room/layout/podRegistry.ts';
import type { PodInstance, PodZone } from '@/room/types/pod.ts';


const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
const layout = useLayoutMStore();

const meta = computed(() => getPodMeta(props.pod.type));
//const isActive = computed(() => layout.activePodId === props.pod.id);
const isMaximized = computed(() => layout.maximizedPodId === props.pod.id);
</script>
//bg-slate-900/90
//bg-default
<template>
  <section
      class="flex h-full min-h-0 w-full flex-col overflow-hidden    box  transition"

      :aria-label="`${pod.title} pod`"
      @mousedown="layout.setActivePod(pod.id)"
  >
    <div class="flex h-9 shrink-0 items-center gap-2    boxHeader px-2.5">
      <div class="flex" style="gap: 3px">
        <span><component :is="pod.icon as Component"   /></span>


        <span>{{ pod.title }}</span>
      </div>




      <div class="flex items-center gap-0.5">


<!--        <UButton-->
<!--            icon="i-solar-close-circle-linear"-->
<!--            color="error"-->
<!--            variant="ghost"-->
<!--            size="xs"-->
<!--            aria-label="Close pod"-->
<!--            @click.stop="layout.closePod(pod.id)"-->
<!--        />-->
      </div>
      <div v-if="$slots.toolbar" >
        <slot name="toolbar" />
      </div>
    </div>
    <div class="boxBody">
      <div class="min-h-0 flex-1 ">
        <slot name="default" />
      </div>
      <slot name="footer" />
    </div>


  </section>
</template>