<template>
<div v-if="us.perm.player" style="gap: 12px; display: flex;flex-direction: column">
  <div>
    <label  >{{ t('PlaybackURL') }}</label>
    <UInput type="text" v-model="playerStore.tmpUrl" size="sm" />
  </div>

  <div v-if="playerStore.model.following" style="display: flex">
    <p  >{{ t('playerAdmin') + playerStore.model.adminName }}</p>
  </div>
  <div >
    <UCheckbox v-model="playerStore.tmpFollowing" id="ingredient1" name="pizza" value="Cheese" />
    <label for="ingredient1" style="padding-inline-start: 10px"> {{ t('playerSelectMeAsAdmin') }} </label>
  </div>

  <div v-if="playerStore.errMessage != ''"
       style="padding: 7px; border-radius: 4px">
    {{ playerStore.errMessage }}
  </div>
  <UButton @click="submit" :label="t('send')" color="neutral" />
</div>

</template>


<script setup lang="ts">
import { useLocalStore } from 'src/stores/localStore';
import { ref } from 'vue';
import { usePlayerStore } from 'src/room/player/playerStore';
import videoPlayer from 'src/room/player/videoPlayer';
import { useUsersStore } from 'src/room/users/usersStore';
// import { useRtcStore } from 'src/room/webrtc/rtcStore.ts';
// import { rtcRoom } from 'src/room/webrtc/rtcRoom.ts';

const  tab=ref('local')
const t = useLocalStore().get;
const playerStore = usePlayerStore();
const us = useUsersStore();

const submit = async () => {
  console.log(playerStore.tmpUrl);
  videoPlayer.publishBtnClick();
};
</script>

<style scoped>

</style>
