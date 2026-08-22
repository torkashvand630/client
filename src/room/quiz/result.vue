<template>
  <Bar :data="qStore.getChartData" :options="options" aria-label="Sales figures" />
  <div style="margin-top: 15px">
    <h5>{{ t('total_result') }}</h5>
    <div>
      <table>
        <thead style="background: #656767; color: white">
          <tr class="">
            <th t="userName">{{ t('option') }}</th>
            <th t="answer">{{ t('count') }}</th>
          </tr>
        </thead>
        <tbody id="quizResultTable">
          <tr>
            <td>{{ t('option_1') }}</td>
            <td>{{ qStore.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 1).length }}</td>
          </tr>
          <tr>
            <td>{{ t('option_2') }}</td>
            <td>{{ qStore.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 2).length }}</td>
          </tr>
          <tr v-if="qStore.question.option3 != ''">
            <td>{{ t('option_3') }}</td>
            <td>{{ qStore.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 3).length }}</td>
          </tr>
          <tr v-if="qStore.question.option4 != ''">
            <td>{{ t('option_4') }}</td>
            <td>{{ qStore.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 4).length }}</td>
          </tr>
        </tbody>
      </table>
    </div>


    <h5 style="margin-top: 15px">{{ t('users_answer') }}</h5>
    <table>
      <thead style="background: #656767; color: white">
        <tr class="">
          <th t="userName">{{ t('user_name') }}</th>
          <th t="answer">{{ t('answer') }}</th>
        </tr>
      </thead>
      <tbody id="quizResultTable">
        <tr v-for="a in qStore.answers" :key="a.userId">
          <td>{{ (a as QuizUserAnswerResponse).userName }}</td>
          <td>{{ (a as QuizUserAnswerResponse).answer }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { useQuizStore } from 'src/room/quiz/quizStore';
import quiz from 'src/room/quiz/quiz';
import { useLocalStore } from 'src/stores/localStore';
import type {QuizUserAnswerResponse} from 'src/model/quiz_pb.ts';
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale
} from 'chart.js'
import { Bar } from 'vue-chartjs'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)
const qStore = useQuizStore();
const t = useLocalStore().get;
/*const o1Count=qStore.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 1).length
const o2Count=qStore.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 2).length
const o3Count=qStore.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 3).length
const o4Count=qStore.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 4).length

let  chartData = [o1Count, o2Count];

let labels= [t('option_1'), t('option_2')];
if(qStore.question.option3 != ''){
  labels.push(t('option_3'))
  chartData.push(o3Count)
}
if(qStore.question.option4 != ''){
  labels.push(t('option_4'))
  chartData.push(o4Count)
}
const data = {
  labels: labels,
  datasets: [{label: '',
    backgroundColor: '#f87979', data: qStore.getChartData }]
};*/
const options= {
  responsive: true
}

</script>

<style scoped>
td {
  max-width: 200px;
  overflow: hidden;
  min-width: 70px;
  padding: 3px 10px;
  border-color: inherit;
  border-style: solid;
  border-width: 1px;
}
</style>
