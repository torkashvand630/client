<script setup lang="ts">
import {computed} from 'vue';
import {getPodMeta} from '@/room/layout/podRegistry.ts';
import type {PodInstance, PodZone} from '@/room/types/pod.ts';
import MyFrame from "@/room/components/myFrame.vue";
import PodMenu from "@/room/components/podMenu.vue";

const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
/**
 * Intentionally EMPTY pod body.
 * Whiteboard / Video / Files / Links / Notes / Poll / Q&A / Chat / Attendees
 * ship as placeholders; the shell, layout and per-pod stores are real.
 */


const meta = computed(() => getPodMeta(props.pod.type));
const instance = computed(() => meta.value.useStore().byId(props.pod.id));
const createdAt = computed(() =>
    instance.value ? new Date(instance.value.createdAt).toLocaleTimeString() : '—'
);
</script>

<template>
  <my-frame :pod="pod" :zone="zone">
<!--    <template v-slot:footer>-->
<!--      fffffff-->
<!--    </template>-->
    <template v-slot:toolbar>
      <pod-menu :pod="pod" :zone="zone" />
    </template>
    <template v-slot:default>
      <div class="lex h-full w-full items-center justify-center overflow-auto p-3">
        <div
            class="flex max-w-xs flex-col items-center gap-3 rounded-xl      px-5 py-6 text-center"
        >
      <span class="flex size-11 items-center justify-center rounded-full ">
        <UIcon :name="meta.icon" class="size-5" :class="meta.accent"/>
      </span>
          <!--      <new-pod></new-pod>-->


        </div>
      </div>
    </template>
  </my-frame>
    </template>
