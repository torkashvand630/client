<script setup lang="ts">
import {useSettingsStore} from "@/room/settings/settingsStore.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";

const setStore=useSettingsStore()
const ls=useLayoutMStore()
</script>

<template>
<div v-if="ls.width>1000" class="meetTitle text-muted">
  {{setStore.meetName}}
</div>
</template>

<style scoped>
.meetTitle{
  text-overflow: ellipsis;
}
</style>