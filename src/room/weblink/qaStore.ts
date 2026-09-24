import {defineStore} from 'pinia'
import {computed, ref} from 'vue'
//import type { Question, QuestionStatus } from './types'
import {type QaAnswer, type QaPodMessage, QaPodMessageType, type Question, QuestionStatus} from 'src/model/qaPod_pb.ts'
import {realtime} from './services/realtime'
import {questionFromPb} from './services/mappers'
import {
    AnswerRequestSchema,
    AssignQuestionRequestSchema,
    EditQuestionRequestSchema,
    EmptySchema,
    QuestionIdRequestSchema
} from './gen/meetpods/v1/rpc_pb'
import {type Question as PbQuestion} from './gen/meetpods/v1/models_pb'
import type {Event} from './gen/meetpods/v1/events_pb'
import {useAttendeesStore} from './attendees'
import {minutesAgoBig} from "@/room/weblink/utils";
import {type WebLinkMessage} from "@/model/webLink_pb.ts";
import signalHelper from "@/room/plugins/signalHelper.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";

export type QaFilter = 'all' | QuestionStatus | 'mine'
//export type QaFilter = 'all' | 'open' | 'answer' | 'dismissed' | 'mine'
export type QaSort = 'newest' | 'oldest' | 'top'

/**
 * Q&A pod store — server-backed.
 */
export const useQaStore = defineStore(
  'pod-qa',
  () => {
    const questions = ref<Question[]>([{
        id: 'q_1',
        text: 'Will the new API be backwards compatible with the v2 SDK?',
        askedBy: 'Lucas Moreau',
        askedById: 'u_lucas',
        askedAt: minutesAgoBig(14),
        status: QuestionStatus.ANSWERED,
        upvotes: ['u_priya', 'u_sofia', 'u_tom'],
        assignedTo: 'Amira Haddad',
        answers: [
            {
                id: 'a_1',
                text: 'Yes – v2 SDK calls will be proxied for at least two release cycles. We will publish a deprecation timeline next month.',
                answeredBy: 'Amira Haddad',
                answeredAt: minutesAgoBig(12),
                answeredById:'',
                privateToAsker: false
            } as QaAnswer
        ],
        upvotesCount:2
    } as Question,
        {
            id: 'q_2',
            text: 'When does the dark-mode beta roll out to all customers?',
            askedBy: 'Priya Nair',
            askedById: 'u_priya',
            askedAt: minutesAgoBig(9),
            status: QuestionStatus.OPEN,
            upvotes: ['u_lucas', 'u_maria', 'u_tom', 'u_sofia', 'u_daniel'],
            assignedTo: 'You',
            answers: [
                {
                    id: 'a_1',
                    text: 'Yes – v2 SDK calls will be proxied for at least two release cycles. We will publish a deprecation timeline next month.',
                    answeredBy: 'Amira Haddad',
                    answeredAt: minutesAgoBig(12),
                    answeredById:'',
                    privateToAsker: false
                } as QaAnswer
            ],
            upvotesCount:0
        } as Question,
        {
            id: 'q_5',
            text: 'What is the wifi password here?',
            askedBy: 'Daniel Okafor',
            askedById: 'u_daniel',
            askedAt: minutesAgoBig(4),
            status: QuestionStatus.DISMISSED,
            upvotes:[] ,
            answers: [],
            assignedTo:'',
            upvotesCount:1
        } as unknown as Question])
    const filter = ref<QaFilter>('all')
    const sort = ref<QaSort>('top')
    /** Moderators see dismissed questions; participants don't */
    const moderatorView = ref(false)
    const attendees = useAttendeesStore()
    const selfId = computed(() => attendees.selfId)

    const visible = computed(() => {
        let f = QuestionStatus.OPEN
        //@ts-ignore
        if(filter.value=='answered') f = QuestionStatus.ANSWERED
        //@ts-ignore
        if(filter.value=='dismissed') f = QuestionStatus.DISMISSED

      let list = questions.value.filter((q) => {
        if (filter.value === 'mine') return q.askedById === selfId.value
        if (filter.value !== 'all') return q.status === f
        return moderatorView.value || q.status !== QuestionStatus.DISMISSED
      })
        console.log(list)
        console.log(filter.value)
      switch (sort.value) {
        case 'oldest':
          list = [...list].sort((a, b) =>Number( a.askedAt - b.askedAt))
          break
        case 'top':
          list = [...list].sort((a , b) => {
            const rank = (q: Question) => (q.status === QuestionStatus.OPEN ? 0 : q.status === QuestionStatus.ANSWERED ? 1 : 2)
            return rank(a) - rank(b) || b.upvotesCount - a.upvotesCount || Number(b.askedAt - a.askedAt)
          })
          break
        default:
          list = [...list].sort((a, b) =>Number( b.askedAt - a.askedAt))
      }
      return list
    })

    const counts = computed(() => ({
      all: questions.value.filter((q) => moderatorView.value || q.status !== QuestionStatus.DISMISSED).length,
      open: questions.value.filter((q) => q.status === QuestionStatus.OPEN).length,
      answered: questions.value.filter((q) => q.status === QuestionStatus.ANSWERED).length,
      dismissed: questions.value.filter((q) => q.status === QuestionStatus.DISMISSED).length,
      mine: questions.value.filter((q) => q.askedById === selfId.value).length
    }))

    const openCount = computed(() => counts.value.open)

    // ---------- Server sync ----------
    function hydrate(list: PbQuestion[]) {
      //questions.value = list.map(questionFromPb)
    }

    function upsert(q: PbQuestion) {
      const next = questionFromPb(q)
      const i = questions.value.findIndex((x) => x.id === next.id)
      //if (i >= 0) questions.value[i] = next
      //else questions.value.unshift(next)
    }

    function applyEvent(ev: Event) {
      switch (ev.payload.case) {
        case 'questionUpserted':
          upsert(ev.payload.value)
          break
        case 'questionRemoved':
            //@ts-ignore
          questions.value = questions.value.filter((q) => q.id !== ev.payload.value!.id)
          break
        case 'answeredCleared':
          questions.value = questions.value.filter((q) => q.status !== QuestionStatus.ANSWERED)
          break
      }
    }

    // ---------- Actions (RPC) ----------
    async function ask(text: string) {
      if (!useUsersStore().perm.qaQuestion) return
      const trimmed = text.trim()
      if (!trimmed) throw new Error('Question cannot be empty')
        const d = {
           text:trimmed,
        } as Question

        const cm = {} as  QaPodMessage
        cm.type = QaPodMessageType.QaPod_add;
        cm.question = d
        signalHelper.sendMessage('QaPodMessage' , cm)
        return d
      // const created = await realtime.rpc('qa.ask', AskRequestSchema, { text: trimmed }, QuestionSchema)
      // upsert(created)
      // return questionFromPb(created)
    }

    function toggleUpvote(id: string)  {
        const cm = {} as  QaPodMessage
        cm.type = QaPodMessageType.QaPod_vote;
        cm.id = id
        signalHelper.sendMessage('QaPodMessage' , cm)
      }
      //realtime.rpc('qa.toggleUpvote', QuestionIdRequestSchema, { id })
    function answer (questionId: string, text: string, privateToAsker = false) {
        if (!useUsersStore().perm.qaAnswer) return
        const trimmed = text.trim()
        if (!trimmed) throw new Error('Question cannot be empty')
        const d = {
            text:trimmed,
            privateToAsker,
        } as QaAnswer

        const cm = {} as  QaPodMessage
        cm.type = QaPodMessageType.QaPod_answer;
        cm.qaAnswer = d
        cm.id = questionId
        signalHelper.sendMessage('QaPodMessage' , cm)
        return d
    }
     // realtime.rpc('qa.answer', AnswerRequestSchema, { questionId, text, privateToAsker })
    function setStatus (id: string, status: QuestionStatus) {
        if (!useUsersStore().perm.qaQuestion) return

        const cm = {} as  QaPodMessage
        cm.type = QaPodMessageType.QaPod_set_status;
        cm.questionStatus = status
        cm.id = id
        signalHelper.sendMessage('QaPodMessage' , cm)

    }
      //realtime.rpc('qa.setStatus', SetQuestionStatusRequestSchema, { id, status: qStatusToPb[status] })
    const assign = (id: string, presenter: string | undefined) =>
      realtime.rpc('qa.assign', AssignQuestionRequestSchema, { id, assignedTo: presenter ?? '' })
    const edit = (id: string, text: string) => realtime.rpc('qa.edit', EditQuestionRequestSchema, { id, text })
    function remove(id: string) {
        if (!useUsersStore().perm.qaQuestion) return
        const cm = {} as  QaPodMessage
        cm.type = QaPodMessageType.QaPod_remove;
        cm.id = id
        signalHelper.sendMessage('QaPodMessage' , cm)

    }
    //realtime.rpc('qa.remove', QuestionIdRequestSchema, { id })
    const clearAnswered = () => realtime.rpc('qa.clearAnswered', EmptySchema, {})

    function reset() {
      filter.value = 'all'
      sort.value = 'top'
    }

    return {
      questions,
      filter,
      sort,
      moderatorView,
      selfId,
      visible,
      counts,
      openCount,
      hydrate,
      applyEvent,
      ask,
      toggleUpvote,
      answer,
      setStatus,
      assign,
      edit,
      remove,
      clearAnswered,
      reset
    }
  },
  { persist: true, persistPaths: ['sort'] }
)
