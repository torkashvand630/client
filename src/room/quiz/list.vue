<template>
  <UButton v-if="us.me.role" color="neutral" variant="soft" size="sm" type="button" :label="t('createNewQuiz')" :icon="piIcon('plus')" @click="quiz.newBtnClick()" style="margin: 12px;margin-bottom: 20px" />
  <template v-for="[a,b] in qs.qMap" :key="a">
    <div v-if="!(b as QuizQuestionModel).deleted" class="quizItem">
      <UCollapsible :default-open="true" class="quizFieldset">
        <UButton
            color="neutral"
            variant="ghost"
            class="quizFieldsetLegend w-full justify-between"
            :label="t('questionNumber') + ' : ' + (b as QuizQuestionModel).qid"
            :trailing-icon="ChevronDown"
            :ui="{ trailingIcon: 'group-data-[state=open]:rotate-180 transition-transform duration-200' }"
            block
        />

        <template #content>
          <div class="quizFieldsetContent">
            <p>{{ (b as QuizQuestionModel).body }}</p>
            <div class="" style="padding-top: 14px">
              <UFieldGroup>
                <UButton v-if="us.me.role" color="neutral" variant="soft" size="sm" :label="t('edit')" @click="quiz.editBtnClick(a)" :icon="piIcon('file-edit')" />
                <UButton color="neutral" variant="soft" size="sm" :label="t('answer')" @click="quiz.answerBtnClick(a)" :icon="piIcon('question')" />
                <UButton v-if="us.me.role" color="neutral" variant="soft" size="sm" :label="t('result')" @click="quiz.resultBtnClick(a)" :icon="piIcon('chart-bar')" />
                <UButton v-if="us.me.role" color="neutral" variant="soft" size="sm" :label="t('delete')" @click="quiz.deleteBtnClick(a)" :icon="piIcon('trash')" />
              </UFieldGroup>
            </div>
          </div>
        </template>
      </UCollapsible>



    </div>
  </template>
</template>
<script setup lang="ts">
import { piIcon } from "src/ui/icons";

const ChevronDown = piIcon('chevron-down');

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

.quizItem {
  max-width: 100%;
  width: 400px;
}

.quizFieldset {
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius);
  margin: 12px;
  overflow: hidden;
}

.quizFieldsetContent {
  padding: 0 12px 12px 12px;
}

</style>
