<script setup lang="ts">
import {ref} from "vue";
import {useLocalStore} from "@/stores/localStore.ts";

import IconHand from "@/assets/icon/iconHand.vue";
import userReactionService from "@/room/components/toolbar/userReaction/userReactionService.ts";
import { reactionIcons, reactionIds } from "@/ui/icons";
import {useUsersStore} from "@/room/users/usersStore.ts";



const t= useLocalStore().get
const us = useUsersStore();


const open = ref(false);

const send=(reaction: number)=>{
  userReactionService.send(reaction)
  setTimeout(()=>{
    open.value = false;
  },500)
}
</script>

<template>
  <UPopover v-model:open="open" :content="{ side: 'bottom', align: 'start', sideOffset: 5 }" :ui="{ content: 'w-auto z-51' }">
    <UButton variant="ghost" color="neutral" aria-haspopup="true" class="!p-1">
      <icon-hand :color="us.raiseHandColor=='' ? 'currentColor' : us.raiseHandColor"  />
    </UButton>

    <template #content>
      <div class="userReactionPanel">
        <UButton
            v-for="id in reactionIds"
            :key="id"
            variant="ghost"
            color="neutral"
            size="lg"
            :icon="reactionIcons[id]"
            @click="send(id)"
        />
      </div>
    </template>
  </UPopover>
</template>

<style scoped>
.userReactionPanel{
  padding: 12px;
}
.userReactionPanel button{
  padding: 6px!important;
}
</style>
