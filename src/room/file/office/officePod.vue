<script setup lang="ts">
import PodMenu from "@/room/components/podMenu.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import {useOfficeFileStore} from "@/room/file/office/officeFileStore.ts";
import {useLocalStore} from "@/stores/localStore.ts";
const t = useLocalStore().get;
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
const office = useOfficeFileStore();
</script>

<template>
  <div class="box">
<!--    <div class="boxHeader">
      {{t('office')}}
      <pod-menu :pod="pod" :zone="zone"/>
    </div>-->
    <div class="boxBody" style="align-items: center">
      <iframe :src="office.getUrl" style="width: 100%; height: 100%; border: none" allow="clipboard-read; clipboard-write; autoplay"> </iframe>

    </div>
  </div>
</template>

<style scoped>

</style>