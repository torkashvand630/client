<script setup lang="ts">

import Webrtc from "@/room/webrtc/webrtc.vue";
import {onMounted, ref, watch} from "vue";
import {useLayoutStore} from "@/room/layout/layoutStore.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
const myRef = ref()
const ls = useLayoutMStore();

onMounted(() => {
  //console.error('mounted webrtc hidden panel');

   useLayoutMStore().webrtcHiddenRef = myRef.value
});
</script>

<template>
  <div v-if="ls.webrtcHiddenRef " style="display: none">
    {{useLayoutMStore().videoVisible}}
  </div>

  <div ref="myRef"   style="display: none" class="tttt">
    <keep-alive>
      <webrtc/>
    </keep-alive>
  </div>
</template>

<style scoped>

</style>