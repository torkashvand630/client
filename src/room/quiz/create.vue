<template>
  <div  >{{ t('enter_quiz_body') }}</div>

  <UTextarea v-model="qStore.question.body" placeholder="" :rows="5"  style="display: block;font-size: 12px;max-width: 95%!important;margin-bottom: 20px" />
  <div style="margin-bottom: 15px;max-width: 100%">{{ t('quiz_option_need') }}</div>
  <div class="quizOptionsPanel">
    <UInput v-model="qStore.question.option1" type="text" size="sm" :placeholder="t('option_1')" />
    <UInput v-model="qStore.question.option2" type="text" size="sm" :placeholder="t('option_2')" />
    <UInput v-model="qStore.question.option3" type="text" size="sm" :placeholder="t('option_3')" />
    <UInput v-model="qStore.question.option4" type="text" size="sm" :placeholder="t('option_4')" />
  </div>

  <p v-if="qStore.createMessage!='' "  >{{ qStore.createMessage }}</p>

  <UButton color="neutral" variant="soft" size="sm" type="button" :label="t('edit_and_publish')" :icon="piIcon('plus')" @click="createBtnClick()" :loading="qStore.submitting" />
  <UButton color="neutral" variant="soft" size="sm" type="button" :label="t('cancel')" :icon="piIcon('close')" @click="qStore.tab.value='list' " />
</template>

<script setup lang="ts">
import { piIcon } from "src/ui/icons";
import { useQuizStore } from 'src/room/quiz/quizStore';
import quiz from 'src/room/quiz/quiz';
import { useLocalStore } from 'src/stores/localStore';
import { ref } from 'vue';

const qStore = useQuizStore();
const t = useLocalStore().get;

function createBtnClick() {
  quiz.createSendBtnClick();
}
//qStore.DrawerTitle=t('quiz_create')
</script>

<style scoped>
 
.quizOptionsPanel {
  width: 450px;
  max-width: 95%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}
</style>
