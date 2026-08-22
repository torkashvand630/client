<script setup lang="ts">
import { computed } from 'vue';
import { useLayoutMStore } from '@/room/layout/layout.store.ts';
import { useViewport } from '@/room/composables/useViewport.ts';

const layout = useLayoutMStore();
const { width } = useViewport();

const activeTitle = computed(
  () => layout.allPods.find((pod) => pod.id === layout.activePodId)?.title ?? 'none'
);
</script>

<template>
  <footer
    class="flex shrink-0 items-center gap-3 overflow-x-auto    px-3 py-1.5 text-[11px] "
  >
    <user-menu></user-menu>
    <span class="inline-flex items-center gap-1.5 text-emerald-400">
      <UIcon name="i-solar-record-circle-linear" class="size-2" /> Connected
    </span>
    <span class="hidden sm:inline">Stage: {{ layout.stagePods.length }}</span>
    <span class="hidden sm:inline">Side: {{ layout.sidePods.length }}</span>
    <span class="truncate">Active pod: <span class="text-slate-400">{{ activeTitle }}</span></span>
    <span class="ml-auto hidden whitespace-nowrap md:inline">
      {{ width }}px · {{ layout.compact ? 'compact (stacked)' : 'wide (side by side)' }}
    </span>
  </footer>
</template>
