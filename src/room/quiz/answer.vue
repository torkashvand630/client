<template>
  <div v-if="true">
    <!--    <div v-html="q.body.replaceAll('\n', '<br>')"></div>-->
    <div>{{ qStore.question.body }}</div>

    <!--    <textarea disabled style="width: 100%;min-height: 150px">{{q.body}}</textarea>-->

    <p style="margin-top: 15px">{{ t('select_correct_option') }}</p>
    <div>
      <URadioGroup
          variant="card"
          v-model="qStore.userSelectedAnswer"
          :items="optionItems"
          class="quizOptions"

      />
    </div>

    <div style="padding: 10px 0">{{ qStore.answerSendMessage }}</div>
    <UButton color="neutral" variant="soft" size="sm" :label="t('send')" @click="quiz.sendAnswer()" :loading="qStore.submitting" :icon="piIcon('send')" />

  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { piIcon } from "src/ui/icons";
import { useQuizStore } from 'src/room/quiz/quizStore';
import quiz from 'src/room/quiz/quiz';
const qStore = useQuizStore();
//let q=qStore.question
import { useLocalStore } from 'src/stores/localStore';
const t = useLocalStore().get;

const optionItems = computed(() => {
  const items: { label: string; value: string }[] = [
    { label: qStore.question.option1, value: '1' },
    { label: qStore.question.option2, value: '2' },
  ];
  if (qStore.question.option3 !== '') items.push({ label: qStore.question.option3, value: '3' });
  if (qStore.question.option4 !== '') items.push({ label: qStore.question.option4, value: '4' });
  return items;
});
</script>

<style scoped>
.quizOptions {
  display: flex;
  flex-direction: column;
  margin-top: 15px;
  gap: 15px;
}


</style>
