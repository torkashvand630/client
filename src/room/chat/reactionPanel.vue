<script setup lang="ts">
import {useChatStore} from "src/room/chat/chatStore.ts";
import {useLocalStore} from "src/stores/localStore.ts";
import {useUsersStore} from "src/room/users/usersStore.ts";
import type {Chat} from "src/model/model_pb.ts";
import chatReactionService from "src/room/chat/chatReaction.ts";
import { reactionIcon } from "@/ui/icons";

const chatStore = useChatStore();
const t = useLocalStore().get;
const us = useUsersStore();
const props = defineProps({item: {} as Chat});
</script>

<template>
  <div v-if="!props.item"/>
  <template v-else>
    <div class="reactionPanel">
      <template v-for="[a, b] in chatStore.reactionList.get(props.item.ID)" :key="a">
        <div v-if="b>0" class="reactionPanelItem">
          {{ b }}
          <UIcon v-if="reactionIcon(a)" :name="reactionIcon(a)!" />
        </div>
      </template>

    </div>


  </template>
</template>

<style scoped>
.reactionPanelItem {
  display: flex;
  font-size: 10px;
  align-items: center;
  gap: 3px;
}
.reactionPanelItem svg{
  width: 16px!important;
  padding: 0px!important;
}
.reactionPanel {
  display: flex;
  flex-direction: row;
  gap: 10px;
}
</style>
