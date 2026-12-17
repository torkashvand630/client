import {type SimpleWbMessage, simpleWbMessageType, type Viewport} from "@/model/model_pb.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import signalHelper from "@/room/plugins/signalHelper.ts";
import appData from "@/plugins/appData.ts";
//import simpleWb from "@/room/simpleWb/simpleWb.ts";
import {useSimpleWbStore} from "@/room/wb/simpleWbStore.ts";
import type {SyncBody} from "@/room/simpleWb/types";
import {usePresence} from 'src/room/simpleWb/composables/usePresence.ts'
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import {useJoinStore} from "@/room/join/joinStore.ts";
import {useWhiteboardStore} from "@/room/wb/stores/whiteboard.ts";
import {viewportService} from "@/room/wb/viewportService.ts";
//import appData from '@/r'
export const wbService = {
    activeDocID: '00',
    activeFileId: 0,
    myID: '',
    activeFile: {
        ID: 0,
        ext: 'pdf',
        name: 'default file',
        pageCount: 7,
        width: 1000,
        height: 800,
        d: null,
        meetID: 1,
        pid: '',
        serverId: '',
        prefix: ''
    },
    sendSelectPage(docId: string, fileId: number) {
        //let d:number =fileId

        const mess = {
            type: simpleWbMessageType.SelectSimpleDoc,
            docId: docId,
            fileId: fileId,
        } as SimpleWbMessage;
        // console.log(mess)
        this.sendToServer(mess);
        const ls = useLayoutMStore()
        if (ls.mobilePod?.type === 'files' && useJoinStore().connectionState.wsConnected) {
            ls.mobilePod = null
            ls.drawer = false
        }
    },
    nextPage() {
        let c: number = +this.activeDocID;
        c++;
        if (c <= this.activeFile.pageCount) {
            this.goToPage(c);
        }
    },
    prevPage() {
        let c: number = +this.activeDocID;
        c--;
        if (c > 0) {
            this.goToPage(c);
        }
    },
    goToPage(docId: number) {
        this.sendSelectPage(docId + '', this.activeFileId);
    },
    sendToServer: function (m: SimpleWbMessage) {


        m.sender = useUsersStore().me.id;
        console.log(m);
        signalHelper.sendMessage("SimpleWbMessage", m)
        // const messQ = {} as MessageRequest;
        // messQ.message.case = 'ProfessionalWhiteboard';
        // messQ.message.value = m;
        // // console.log((messQ))
        //
        // hub.send(messQ);
    },
    onResize() {
        //this.setViewport()
        //simpleWb.wb.fitToContent()
    },
    setViewport() {
        return;
        /* const canvas = simpleWb.wb.canvas;
         console.error(simpleWb.wb.canvas)
         let f = this.activeFile
         const backgroundElm = document.getElementById('backgroundElm')
         if (!backgroundElm) return;
         //simpleWb.wb.fitToContent()
         if (f.ID == 0) {
             //  backgroundElm.style.setProperty('background-position', '0 , 0');
             backgroundElm.style.setProperty('background-size', "22px 22px");
             backgroundElm.style.setProperty('background-repeat', 'repeat');
             backgroundElm.style.setProperty('background-image', "radial-gradient(circle, var(--app-grid) 1px, transparent 1px)");
             return;
         }
         let bgImage;
         let prefix = '';
         if (f.serverId !== '') prefix = '/fs/' + f.serverId;
         if (f.ext !== '.pdf') {
             bgImage = appData.host + prefix + '/upload/pdf/' + appData.meet.ID + '/' + f.pid + f.ext;
         } else {
             bgImage = appData.host + prefix + '/upload/pdf/' + appData.meet.ID + '/' + f.pid + '/' + f.prefix + this.activeDocID + '.png';
         }
         console.log(bgImage);
         let zoom = simpleWb.wb.zoom
         console.warn('zoom', zoom)
         let w = f.width * zoom;
         let h = f.height * zoom;
         const left = canvas.viewportTransform[4]// canvas._offset.left
         const top = canvas.viewportTransform[5]//canvas._offset.top
         console.log(canvas.viewportTransform)
         const width = canvas.width
         const height = canvas.height
         backgroundElm.style.setProperty('background-size', w + 'px, ' + h + 'px');
         backgroundElm.style.setProperty('background-repeat', 'no-repeat');
         backgroundElm.style.setProperty('background-image', `url(${bgImage})`);
         backgroundElm.style.setProperty('background-position-x', left + 'px');
         backgroundElm.style.setProperty('background-position-y', top + 'px');*/
        //backgroundElm.style.setProperty('background-position', left + 'px , ' + top+'px' );//'0 , 0');

    },
    setViewport2() {

    },
    setReadOnly() {
        const r = useSimpleWbStore().getReadOnly
        if (r) {
            //simpleWb.wb.setTool('pan')
            // simpleWb.wb.canvas.sel
        }
    },
    onEditBtnClick() {
        const data = !useSimpleWbStore().manualEdit as unknown as string;
        const myBound = viewportService.calBound()
        const  v = {
            changeOwner:true,
            x : myBound.x,
            y : myBound.y,
            w: myBound.x2,
            h: myBound.y2,

        } as Viewport
        const mess = {
            type: simpleWbMessageType.changeEditor,
            docId: this.activeDocID,
            fileId: this.activeFileId,
            data: data,
            viewport: v,
        } as SimpleWbMessage;
        console.log(mess)
        this.sendToServer(mess);
    },
    getChangeEditor(m: SimpleWbMessage) {
        console.warn(m);


        const store = useSimpleWbStore()
        if (m == null) return;
        // simpleWb.wb.clearPeers()
        //usePresence(simpleWb.wb).clearPeers()
        if (m.sender == useUsersStore().me.id) {
            //console.error('me editor')
            const t = m.data == "" ? 0 : 1000

            setTimeout(() => {
                store.manualEdit = true;

                //useWhiteboardStore().readOnly = false
                //this.setReadOnly()
            }, t)


        } else {
            store.manualEdit = false;
            //useWhiteboardStore().readOnly = true;
            // this.setReadOnly()
        }
        if(m.viewport){
            if(m.viewport.changeOwner){
                useSimpleWbStore().viewportOwner = m.viewport.userId
                viewportService.serverViewport = m.viewport
                if(useSimpleWbStore().syncMyViewportWithEditor && m.viewport.userId != useUsersStore().me.id) {

                    viewportService.setServerViewport()
                }
            }

        }


    },

    sendCommit(msg: SyncBody) {

    },
    changePerm(oldPerm: boolean , newPerm: boolean) {
        if(oldPerm == newPerm) return;
        //if(useLayoutMStore().mainPod.type != 'whiteboard') return;
        if (!newPerm ) {
            const wbStore = useSimpleWbStore()
            wbStore.manualEdit = false;
            if(wbStore.viewportOwner==useUsersStore().me.id){
                wbStore.viewportOwner = ''
            }
            //simpleWb.wb.setTool('pan')
        }

    }

}