<script setup lang="ts">

import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import simpleNote from "./simpleNote.vue";
import noteIndex from "./pages/noteIndex.vue";
import {useSettingsStore} from "@/room/settings/settingsStore.ts";

const setStore= useSettingsStore()

const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
//const editorRef = ref(null)

</script>

<template>
  <note-index v-if="setStore.clientConfig.NotesEnable" :pod="pod" :zone="zone" />
  <simple-note v-else :pod="pod" :zone="zone" />
</template>

<style scoped>

</style>