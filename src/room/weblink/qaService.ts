import {type WebLinkDto, type WebLinkMessage, WebLinkMessageType} from "@/model/webLink_pb.ts";
import {useLinksStore} from "@/room/weblink/linksStore.ts";
import {type QaPodDto, type QaPodMessage, QaPodMessageType} from "@/model/qaPod_pb.ts";
import {useQaStore} from "@/room/weblink/qaStore.ts";

const qaService = {
    initData: function (m: QaPodDto) {
        console.log(m)
        if (!m) return;
        const store = useQaStore()
        store.questions = m.items;

    },
    parse: (m: QaPodMessage): void => {
        console.log(m)
        switch (m.type) {
            case QaPodMessageType.QaPod_add:
                qaService.getAdd(m)
                break;
            case QaPodMessageType.QaPod_answer:
                qaService.getAnswer(m)
                break;
            case QaPodMessageType.QaPod_set_status:
                qaService.getSetStatus(m)
                break;
            case QaPodMessageType.QaPod_edit:
                qaService.getEdit(m)
                break;
            case QaPodMessageType.QaPod_remove:
                qaService.getRemove(m)
                break;
            default:
                console.error('QaPodMessage type not fount ', m)
        }
    },
    getAdd(m: QaPodMessage) {
        const item = m.question
        if (!item) return;
        const store = useQaStore()
        store.questions.push(item)
    },
    getAnswer(m: QaPodMessage) {
        const item = m.qaAnswer
        if (!item) return;
        const store = useQaStore()
        const i = store.questions.findIndex((x) => x.id === m.id)
        if (i >= 0) {
            const q = store.questions[i]
            if(!q) return
            q.answers.push(item)
        }
        //store.questions.push(item)
    },
    getSetStatus(m: QaPodMessage) {

        const store = useQaStore()
        const i = store.questions.findIndex((x) => x.id === m.id)
        if (i >= 0) {
            const q = store.questions[i]
            if(!q) return
            q.status = m.questionStatus
        }
        //store.questions.push(item)
    },
    getEdit(m: QaPodMessage) {
        const item = m.question
        if (!item) return;
        const store = useQaStore()
        const i = store.questions.findIndex((x) => x.id === m.id)
        if (i >= 0) {
            store.questions[i] = item
            // const q = store.questions[i]
            // if(!q) return
            // q.answers.push(item)
        }
        //store.questions.push(item)
    },
    getRemove(m: QaPodMessage) {

        const store = useQaStore()
        store.questions = store.questions.filter((l) => l.id !== m.id)

    },
}
export default qaService