import {NoteMessageType} from "@/model/model_pb.ts";
import {type WebLinkDto, type WebLinkMessage, WebLinkMessageType} from "@/model/webLink_pb.ts";
import {useLinksStore} from "@/room/weblink/linksStore";

const linkService = {

    initData: function (m: WebLinkDto) {
        console.log(m)
        if (!m) return;
        const store = useLinksStore()
        store.links = m.items;
        store.broadcastedId = m.broadcastId
    },
    parse: (m: WebLinkMessage): void => {
        console.log(m)
        const t = m.type
        switch (m.type) {
            case WebLinkMessageType.webLink_add:
                linkService.getAdd(m)
                break;
            case WebLinkMessageType.webLink_edit:
                linkService.getEdit(m)
                break;
            case WebLinkMessageType.webLink_remove:
                linkService.getRemove(m)
                break;
            case WebLinkMessageType.webLink_broadcast:
                linkService.getBroadcast(m)
                break;
            default:
                console.error('WebLinkMessageType not fount ', m)


        }
    },
    getAdd(m: WebLinkMessage) {
        const item = m.item
        if (!item) return;
        const store = useLinksStore()
        store.links.push(item)
    },
    getEdit(m: WebLinkMessage) {
        console.log(m)
        const item = m.item
        if (!item) return;
        const store = useLinksStore()
        const i = store.links.findIndex((x) => x.id === item.id)
        if (i >= 0) store.links[i] = item
        else store.links.push(item)
    },
    getRemove(m: WebLinkMessage) {
        console.log(m)
        const store = useLinksStore()
        store.links = store.links.filter((l) => l.id !== m.id)

    },
    getBroadcast(m: WebLinkMessage) {
        console.log(m)
        const store = useLinksStore()
        store.broadcastedId = m.id

    }
}
export default linkService