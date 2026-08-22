<template>
  <div class="box">
    <div class="boxHeader">
      <span>pull</span>
      <pod-menu :pod="pod" :zone="zone"/>
    </div>
    <div class="boxBody" style="align-items: center">
      <div class="quizScroll pod-scroll">
        <div class="quizPanel" style="align-items: stretch;max-width: 500px">
          <list v-if="qs.tab && qs.tab.value=='list'"/>
          <create v-else-if="qs.tab &&  qs.tab.value=='create'"/>
          <delete v-else-if="qs.tab &&  qs.tab.value=='delete'"/>
          <item-panel v-else/>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {useQuizStore} from 'src/room/quiz/quizStore';
import Create from 'src/room/quiz/create.vue';
// import Answer from 'src/room/quiz/answer.vue';
// import Result from 'src/room/quiz/result.vue';
import {useUsersStore} from 'src/room/users/usersStore';
import {onMounted, ref} from 'vue';
import {useLocalStore} from 'src/stores/localStore';
// import type {QuizQuestionModel} from 'src/model/quiz_pb';
// import quiz from 'src/room/quiz/quiz.ts';
// import Users from "src/room/users/users.vue";
// import Chats from "src/room/chat/chats.vue";
import List from "src/room/quiz/list.vue";
import Delete from "src/room/quiz/delete.vue";
import ItemPanel from "src/room/quiz/itemPanel.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import PodMenu from "@/room/components/podMenu.vue";

const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);

const us = useUsersStore()
const qs = useQuizStore();
const t = useLocalStore().get;
const localStore = useLocalStore();


onMounted(() => {

});
</script>

<style scoped>
.quizScroll {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
}

.quizPanel {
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