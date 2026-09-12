<template>
<div v-if="us.perm.player" style="gap: 12px; display: flex;flex-direction: column">
  <div style="max-width: 95%;width: 400px">
    <div  >{{ t('PlaybackURL') }}</div>
    <UInput type="url"  v-model="playerStore.tmpUrl" as="any"  style="width: 300px;max-width: 95%"  />
  </div>

  <div v-if="playerStore.model.following" style="display: flex">
    <p  >{{ t('playerAdmin') + playerStore.model.adminName }}</p>
  </div>
  <div >
    <UCheckbox v-model="playerStore.tmpFollowing" id="ingredient1" :label="t('playerSelectMeAsAdmin')"   />
<!--    <label for="ingredient1" style="padding-inline-start: 10px"> {{ t('playerSelectMeAsAdmin') }} </label>-->
  </div>

  <div v-if="playerStore.errMessage != ''"
       style="padding: 7px; border-radius: 4px">
    {{ playerStore.errMessage }}
  </div>
  <UButton @click="submit" variant="soft" color="neutral" :label="t('send')" class="items-center"  style="margin-top: 15px ; max-width: 70px!important;" />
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
