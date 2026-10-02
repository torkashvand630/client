import {useQuizStore} from 'src/room/quiz/quizStore';
import type {
  QuizModel,
  QuizQuestionModel,
  QuizShowResult,
  QuizTotalAnswer,
  QuizUserAnswerResponse,
  QuizUserAnswerRequest,
  UsersAnswer, QuizUtils
} from 'src/model/quiz_pb';
//import {MessageRequest} from 'src/model/messaging_pb';
//import hub from 'src/room/plugins/hub';
import {QuizQuestionModelSchema} from "src/model/quiz_pb";
import {useUsersStore} from 'src/room/users/usersStore';
import {useLocalStore} from 'src/stores/localStore';
import type {MessageRequest} from "src/model/messaging_pb.ts";
import signalHelper from "src/room/plugins/signalHelper.ts";
import { create, fromBinary, toBinary, toJson } from "@bufbuild/protobuf";

const quiz = {
  setActiveTab(tab : string){

    const qStore = useQuizStore();
    qStore.tab.value=tab
   if(1) return;
    if(qStore.tab){
      qStore.tab.value=''
      setTimeout(()=>{
        qStore.tab.value=tab
      },220)

    }else {
      qStore.tab={ value: tab , label: ''}
    }

  },
  iconClick() {
    const qStore = useQuizStore();
    const t =useLocalStore().get
    qStore.Drawer = !qStore.Drawer;
    qStore.DrawerTitle=t('quiz_title')
    this.setActiveTab('list');
    qStore.question= {} as QuizQuestionModel
  },

  createSendBtnClick() {
    const qStore = useQuizStore();
    const t = useLocalStore().get;
    qStore.createMessage = '';
    console.log(qStore.question.body);
    console.log(qStore.question.option1);
    const c = {} as QuizQuestionModel
    c.body = qStore.question.body.trim();
    c.option1 = qStore.question.option1.trim();
    c.option2 = qStore.question.option2.trim();
    c.option3 = qStore.question.option3.trim();
    c.option4 = qStore.question.option4.trim();
    c.qid = qStore.question.qid
    c.dbId = qStore.question.dbId
    if (c.body == '') {
      qStore.createMessage = t('quiz_front_textEmpty');
      return;
    }

    if (c.option1 == '' || c.option2 == '') {
      qStore.createMessage = t('quiz_front_optionEmpty');
      return;
    }
    qStore.submitting = true;
    setTimeout(() => {
      qStore.submitting = false;
    }, 1000);
    //c.body=c.body.replaceAll('\n','<br>')
    console.log(c)
    signalHelper.sendMessage("quizCreate" , c)
    // const messQ = {} as  MessageRequest
    // messQ.message.case = 'quizCreate';
    // messQ.message.value = c;
    // hub.send(messQ);
    qStore.createMessage = '';
  },
  getQuizCreate(m: QuizQuestionModel) {
    console.log(m)
    const qStore = useQuizStore();
    qStore.qMap.set(m.qid, m)
    qStore.answerMap.set(m.qid, new Map<string, QuizUserAnswerResponse>())
    if(m.ownerId==useUsersStore().me.id){
      qStore.tab.value='list'
    }
    if(qStore.question.qid==m.qid){
       qStore.question=m;
       qStore.answers= [] as QuizUserAnswerResponse[];
      this.setActiveTab('answer');
      // qStore.tab && (qStore.tab.value = 'answer')
    }


  },
  newBtnClick() {
    console.log('new')
    const qStore = useQuizStore();
    qStore.question = create(QuizQuestionModelSchema , {})
    this.setActiveTab('create');

   // qStore.tab.value = 'create'
  },
  editBtnClick(id: number) {
    this.setActiveQuestion(Number(id), 'edit')
  },
  deleteBtnClick(id: number) {
    this.setActiveQuestion(Number(id), 'delete')
  },
  deleteSendBtnClick() {
    const qStore = useQuizStore();
    if(!useUsersStore().me.role) return;
    qStore.submitting = true;
    setTimeout(() => {
      qStore.submitting = false;
    }, 1000);
    console.log('delete req : ', qStore.question.qid)
    const c = {} as  QuizUtils
    c.type='delete'
    c.qid = qStore.question.qid
    signalHelper.sendMessage("QuizUtils" , c)
    setTimeout(()=>{
      this.setActiveTab('list');
    },1000)
    //
    // const messQ = {} as MessageRequest
    // messQ.message.case = 'QuizUtils';
    // messQ.message.value = c;
    // hub.send(messQ);
  },
  getDeleteQuiz(m : QuizUtils){
    const qStore = useQuizStore();
    console.log(m);
    if (qStore.question.qid==m.qid){
      qStore.question={} as QuizQuestionModel
      const t=qStore.tab.value
      if( qStore.Drawer && (t=='edit' || t=='delete' || t=='answer'|| t=='result')){
        qStore.tab.value='list'
      }
    }
    qStore.qMap.delete(m.qid)
    qStore.answerMap.delete(m.qid)
  },
  parseQuizUtils(m : QuizUtils){

    console.log(m);

    if (!m) return;
    switch (m.type) {
      case 'delete':
        this.getDeleteQuiz(m)
        break
      default:
        console.log('mess type not found')
        return;

    }

  },
  setActiveQuestion(id: number, activeTab: string) {
    console.log(activeTab, id)
    const qStore = useQuizStore();
    console.log(typeof id)
    console.log(qStore.qMap)
    const q = qStore.qMap.get(id)
    if (!q) {
      console.log('q id not found')
      return
    }

    qStore.question = Object.assign({}, q); //q.clone()
    console.log(qStore.answerMap)
    console.log(typeof id)
    const temp = qStore.answerMap.get(id)
    if (temp) {
      this.setActiveTab(activeTab);
      //qStore.tab.value = activeTab
      qStore.answers = Array.from(temp.values());
    }
    else {
      console.log('answerMap  not found')
    }

  },
  answerBtnClick(id: number) {
    this.setActiveQuestion(Number(id), 'answer')
  },
  resultBtnClick(id: number) {

    this.setActiveQuestion(Number(id), 'result')
  },

  initModel(m: QuizModel, showModal: boolean): any {
    const qStore = useQuizStore();
    console.log(m);
    if (!m) return;
    qStore.qMap.clear()

    const qt = new Map(Object.entries(m.questions));
    qt.forEach((v) => {
      qStore.qMap.set(v.qid, v)
    })
    //  qStore.answerMap=new Map(Object.entries(m.fullUsersAnswer));
    const t = new Map(Object.entries(m.fullUsersAnswer)); // m.fullUsersAnswer satisfies Map<number, UsersAnswer>
    qStore.answerMap = new Map() as Map<number, Map<string, QuizUserAnswerResponse>>;
    // // @ts-ignore
    // t.forEach((value: UsersAnswer, key: number) => {
    //   console.log(key, value.answers);
    // });
    t.forEach((value, key) => {
      const r = new Map<string, QuizUserAnswerResponse>()
      Object.entries(value.answers).forEach((v, k) => {
        r.set(v[0], v[1])
      })
      qStore.answerMap.set(value.qid, r)
      //qStore.answerMap.get(key)
    })

    // m.fullUsersAnswer as.forEach((key , value) => {
    //   console.log(key ,  value)
    // })

    if (useUsersStore().me.role == 1) qStore.tab.value = 'list';
    // qStore.UsersAnswer = new Map(Object.entries(m.usersAnswer));

    if (showModal) {
      qStore.Drawer = true;
      this.setActiveTab('answer');
      //qStore.tab.value = 'answer';
    }

  },

  sendAnswer(): any {
    const qStore = useQuizStore();

    const sel = +qStore.userSelectedAnswer;
    if (sel > 4 || sel < 1) return;
    qStore.submitting = true;
    setTimeout(() => {
      qStore.submitting = false;
    }, 1500);

    const c = {} as QuizUserAnswerRequest
    c.answer = sel;
    c.qid = qStore.question.qid
    signalHelper.sendMessage("quizAnswer" , c)

    // const messQ = {} as MessageRequest
    // messQ.message.case = 'quizAnswer';
    // messQ.message.value = c;
    // hub.send(messQ);
    const t = useLocalStore().get;
    qStore.answerSendMessage = t('quiz_front_answerSend');
    setTimeout(() => {
      qStore.answerSendMessage = '';
    }, 2000);
  },

  getAnswer(m: QuizUserAnswerResponse): any {
    const qStore = useQuizStore();
    console.log(m);

    if (!m) return;
    if (m.answer > 4 || m.answer < 1) return;
    console.log(qStore.answerMap)
    const t = qStore.answerMap.get(m.qid)
    console.log(t)
    if (t)
      t.set(m.userId, m)
    else {
      const temp = new Map<string, QuizUserAnswerResponse>()
      temp.set(m.userId, m)
      qStore.answerMap.set(m.qid, temp)
    }


    const found = qStore.answers.find(item => {
      return (item as QuizUserAnswerResponse).userId == m.userId;
    });

    if (found) (found as QuizUserAnswerResponse).answer = m.answer
    else qStore.answers.push(m)

  },
};
export default quiz;
