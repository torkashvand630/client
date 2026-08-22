<template>
  <USlideover
      v-model:open="qs.Drawer"
      :title="qs.DrawerTitle"
      :side="localStore.isRtl ? 'right' : 'left'"
      :ui="{ content: 'w-[500px] max-w-full' }"
  >
    <template #body>
      <quiz />
    </template>
  </USlideover>
</template>

<script setup lang="ts">
import { useQuizStore } from 'src/room/quiz/quizStore';
import Create from 'src/room/quiz/create.vue';
// import Answer from 'src/room/quiz/answer.vue';
// import Result from 'src/room/quiz/result.vue';
import { useUsersStore } from 'src/room/users/usersStore';
import {onMounted, ref} from 'vue';
import { useLocalStore } from 'src/stores/localStore';
// import type {QuizQuestionModel} from 'src/model/quiz_pb';
// import quiz from 'src/room/quiz/quiz.ts';
// import Users from "src/room/users/users.vue";
// import Chats from "src/room/chat/chats.vue";
import List from "src/room/quiz/list.vue";
import Delete from "src/room/quiz/delete.vue";
import ItemPanel from "src/room/quiz/itemPanel.vue";
import Quiz from "@/room/quiz/quiz.vue";


const us=useUsersStore()
const qs = useQuizStore();
const t = useLocalStore().get;
const localStore = useLocalStore();



onMounted(() => {

});
</script>

<style scoped>
.quizPanel{
  padding: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 100%;
  gap: 12px;
  align-content: stretch;
  justify-content: space-around;
}
</style>
