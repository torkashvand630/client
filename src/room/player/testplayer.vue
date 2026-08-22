<template>
  <div id="playerBox" class="playerBox box">
    <div class="boxHeader">
      <span> {{ t('mediaPlayer') }} </span>
      <span v-if="playerStore.model.following">
        {{ t('playerAdmin') + playerStore.model.adminName }}
      </span>
    </div>
    <!--    <video id="my-video" class="video-js"-->
    <!--           controls-->
    <!--           preload="auto"-->
    <!--           style="width: 100%;height: 100%"   >-->

    <!--    </video>-->
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { usePlayerStore } from 'src/room/player/playerStore';

const playerStore = usePlayerStore();
import { useLocalStore } from 'src/stores/localStore';
const t = useLocalStore().get;
onMounted(() => {});
</script>

<style scoped>
.playerBox {
  /*width: 100%;*/
  /* height: 100%; */
  display: none;
  overflow: hidden;
  /*align-content: stretch;*/
  /*justify-content: center;*/
  /*align-items: center;*/
}
.boxHeader {
  display: flex;
  flex-direction: row;
  justify-content: space-evenly;
  align-items: center;
}
</style>
