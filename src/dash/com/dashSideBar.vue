<script setup lang="ts">
import {useDashStore} from "src/dash/stores/dashStore.ts";
import {useLocalStore} from "src/stores/localStore.ts";
import DashSideContent from "src/dash/com/dashSideContent.vue";
import DashSideContent2 from "src/dash/com/dashSideContent2.vue";

const dashStore=useDashStore()
const localStore=useLocalStore()
</script>

<template>
  <USlideover
      v-model:open="dashStore.Drawer"
      :side="localStore.isRtl ? 'right' : 'left'"
      :ui="{ content: 'w-[280px] max-w-full' }"
  >
    <template #content>
      <div class="h-full w-full max-w-full overflow-y-auto">
        <dash-side-content2 />
      </div>
    </template>
  </USlideover>
<div v-if="dashStore.toggleSideBar || true" :class="(dashStore.toggleSideBar ? '' : 'dashSideBarW0') +' dashBox dashSideBar'" style="" >
  <dash-side-content2 />
</div>
</template>

<style scoped>

</style>
