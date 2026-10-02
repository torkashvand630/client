<script setup lang="ts">
import {ref} from "vue";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import {useLocalStore} from "@/stores/localStore.ts";
import SelectPod from "@/room/components/selectPod.vue";
const t = useLocalStore().get;
const localStore = useLocalStore();

const open = ref(false)

</script>

<template>
  <USlideover
      v-model:open="useLayoutMStore().drawer"
      :side="localStore.isRtl ? 'right' : 'left'"
      :ui="{ content: 'w-[500px] max-w-full z-10' }"
  >
    <template #content>
      <div class="h-full w-full max-w-full overflow-hidden ">
        <select-pod v-if="useLayoutMStore().mobilePod!=null" :pod="useLayoutMStore().mobilePod" zone="drawer" />
      </div>
    </template>
  </USlideover>

</template>

<style scoped>

</style>