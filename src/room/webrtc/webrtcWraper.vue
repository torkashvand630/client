<script setup lang="ts">
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import {useLayoutStore} from "@/room/layout/layoutStore.ts";
import {onMounted, ref} from "vue";
import IconArrow from "@/assets/icon/iconArrow.vue";
import {useUsersStore} from "@/room/users/usersStore.ts";
import PodMenu from "@/room/components/podMenu.vue";
import {useLocalStore} from "@/stores/localStore.ts";

const layout = useLayoutMStore();
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.warn(props);
const ls = useLayoutStore();
const myRef = ref<HTMLDivElement>();
const us= useUsersStore()
const t = useLocalStore().get;

onMounted(() => {
  console.log("pane_1_1");
  layout.rtcRef && myRef.value?.appendChild(layout.rtcRef);
})
</script>

<template>

  <div ref="myRef" class="box" style="flex: 1;height: 100%;max-width: 100%">
    <div class="boxHeader" v-if="!us.me.IsRecorder" style="padding: 4px">
      {{t('videoConference')}}
      <pod-menu :pod="pod" :zone="zone" />
    </div>
  </div>

</template>

<style scoped>

</style>