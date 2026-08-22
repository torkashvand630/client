import {type DiagramMessage, DiagramMessageType, type DiagramModel, type WbMessage} from "src/model/model_pb.ts";
import {useDiagramStore} from "src/room/diagram/diagramStore.ts";
import {useUsersStore} from "src/room/users/usersStore.ts";
import signalHelper from "src/room/plugins/signalHelper.ts";
import diagramFrame from "src/room/diagram/diagramFrame.ts";

const diagram = {

    onIconClick(){
        const  us = useUsersStore()
        if (us.me.role) return;
    },

    parse: function(m: DiagramMessage) {
        console.log(m)
        // console.log(manager)

        if (m == null) return;
        //  if(!m.meetControl) return;
        switch (m.type) {
            case DiagramMessageType.selectPage:
                this.getSelectPage(m)
                break;
            default:
                console.error(' diagram message type not found');
                break;

        }
    },
    getSelectPage: function(m: DiagramMessage) {
        console.log(m.pageId)
        const ds = useDiagramStore()
        ds.model.pageId = m.pageId
        if(m.sender != useUsersStore().me.id){
            diagramFrame.sendPageIdToIframe()
        }

    },

    initModel: function(m: DiagramModel) {
        console.log(m)
        const ds = useDiagramStore();
        ds.model = m
    },
    sendToServer: function(m: DiagramMessage) {
        console.log(m)
        //m.sender = useUsersStore().me.id;
        signalHelper.sendMessage("DiagramMessageRequest" , m)
        // const messQ = {} as MessageRequest;
        // messQ.message.case = 'ProfessionalWhiteboard';
        // messQ.message.value = m;
        // // console.log((messQ))
        //
        // hub.send(messQ);
    },
}

export default diagram;