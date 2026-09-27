<script setup lang="ts">
import chatReactionService from "src/room/chat/chatReaction.ts";
import { reactionIcons, reactionIds } from "@/ui/icons";
</script>

<template>
  <div class="chatReactionPanel">
    <UButton
        v-for="id in reactionIds"
        :key="id"
        variant="ghost"
        color="neutral"
        :icon="reactionIcons[id]"
        @click="chatReactionService.send(id)"
    />
  </div>
</template>

<style scoped>
.chatReactionPanel .p-button {
  padding: 4px;
  margin: 0px;
  font-size: 28px;
}
</style>
