<template>
  <div style="margin: 15px">
    <p> ID :  {{ qs.question.qid}}</p>

    <p>{{qs.question.body}}</p>

  </div>
  <UButton v-if="us.me.role" color="warning" size="sm" type="button" :label="t('deleteThisQuiz')" :icon="piIcon('trash')" @click="quiz.deleteSendBtnClick()" :loading="qs.submitting" />
  <q-btn color="deep-orange" :label="t('deleteThisQuiz')" @click="quiz.deleteSendBtnClick()" />
  <UButton color="neutral" variant="soft" size="sm" type="button" :label="t('cancel')" :icon="piIcon('close')" @click="qs.tab.value='list' " />
</template>
<script setup lang="ts">
import { piIcon } from "src/ui/icons";
import {useUsersStore} from "src/room/users/usersStore.ts";
import {useQuizStore} from "src/room/quiz/quizStore.ts";
import {useLocalStore} from "src/stores/localStore.ts";
import quiz from "src/room/quiz/quiz.ts";
import type {QuizQuestionModel} from "src/model/quiz_pb.ts";

const us=useUsersStore()
const qs = useQuizStore();
const t = useLocalStore().get;
const localStore = useLocalStore();
</script>



<style scoped>

</style>
