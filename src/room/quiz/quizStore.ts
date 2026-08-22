import {defineStore} from 'pinia';
import type {QuizModel, QuizQuestionModel, QuizUserAnswerResponse, UsersAnswer} from 'src/model/quiz_pb';
import  { QuizQuestionModelSchema} from 'src/model/quiz_pb';
import { useLocalStore } from 'src/stores/localStore';
//import {reactive} from "vue";
import { create, fromBinary, toBinary, toJson , fromJson} from "@bufbuild/protobuf";
const emptyQ: QuizQuestionModel =  {
  option1:'11111',
  option2:'',
  option3:'',
  option4:'',
  body:''
} as QuizQuestionModel ;

export const useQuizStore = defineStore('quiz', {
  state: () => {
    return {
      question: create(QuizQuestionModelSchema , {}),// as QuizQuestionModel,
      qMap: new Map() as Map<number, QuizQuestionModel>,
      answerMap: new Map() as Map<number, Map<string, QuizUserAnswerResponse>>,
      answers: [] as QuizUserAnswerResponse[],
      Drawer: false,
      DrawerTitle: 'Quiz',
      activeTab: 'answer',
      tab: { value: 'list' , label:'' },
      createMessage: '',
      userSelectedAnswer: 0,
      answerSendMessage: '',
      submitting: false,
    };
  },
  getters: {

    getChartData: state => {
      const t = useLocalStore().get;
      const o1Count=state.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 1).length
      const o2Count=state.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 2).length
      const o3Count=state.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 3).length
      const o4Count=state.answers.filter((a) => (a as QuizUserAnswerResponse).answer == 4).length

      let labels= [t('option_1'), t('option_2')];
      let  chartData = [o1Count, o2Count];

      if(state.question.option3 != ''){
        labels.push(t('option_3'))
        chartData.push(o3Count)
      }
      if(state.question.option4 != ''){
        labels.push(t('option_4'))
        chartData.push(o4Count)
      }
      console.log(chartData)

      let data = {
        labels: labels,
        datasets: [{label: '',
          backgroundColor: '#f87979', data: chartData }]
      };
      return data

    }
  },
  actions: {
    increment() {

    },
  },
});
