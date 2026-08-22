<script setup lang="ts">
import type { PodZone } from '@/room/types/pod.ts';

defineProps<{ zone: PodZone }>();
</script>

<template>
  <div
    class="flex h-full w-full items-center justify-center rounded-xl     p-4 text-center"
  >
    <div class="max-w-60">
      <UIcon name="i-solar-add-square-linear" class="mb-2 size-7 " />
      <p class="text-sm font-medium text-slate-400">
        No pods {{ zone === 'stage' ? 'on the stage' : 'in the side column' }}
      </p>
      <p class="mt-1 text-xs text-slate-600">
        Use the toolbar dropdown
        <span class="font-semibold text-slate-500">
          “Add to {{ zone === 'stage' ? 'Stage' : 'Side' }}”
        </span>
        to place a pod here.
      </p>
    </div>
  </div>
</template>
