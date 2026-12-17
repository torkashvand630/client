import type {SyncMessage} from "@/room/wb/types/whiteboard.ts";
//import type {Transport} from "@/room/simpleWb/core/transport.ts";
import {createTransport, resolveConnectionConfig} from "@/room/simpleWb/core/connection.ts";
//import type {Whiteboard} from "@/room/simpleWb/core/whiteboard.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
//import {Canvas, Image, Point} from "fabric";
import {type SimpleWbMessage, simpleWbMessageType} from "@/model/model_pb.ts";
import fileService from "@/room/file/file/fileService.ts";
import {useSimpleWbStore} from "@/room/wb/simpleWbStore.ts";
import {useFileStore} from "@/room/file/file/fileStore.ts";
import {wbService} from "@/room/wb/wbService.ts";
import appData from "@/plugins/appData.ts";

import {DecompressBlob} from "@/room/simpleWb/util.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import {useWhiteboardStore} from "@/room/wb/stores/whiteboard.ts";
import {ms} from "@nuxt/ui/locale";
import {ref} from "vue";
import WhiteboardCanvas from "@/room/wb/components/WhiteboardCanvas.vue";
import {viewportService} from "@/room/wb/viewportService.ts";

//const transport: Transport
const wb = {
    canvasRef : ref<InstanceType<typeof WhiteboardCanvas> | null>(null),
    async connect() {
        const r = resolveConnectionConfig()
        console.log(r)
        //r.serverUrl='http://localhost:8080'
        const {transport} = await createTransport(r)
    },
    parse: function (m: SimpleWbMessage) {
        // console.error(m)
        // console.log(manager)

        if (m == null) return;
        switch (m.type) {
            case simpleWbMessageType.basic:
                this.getBasicMessage(m);
                break;
            case simpleWbMessageType.changeEditor:
                wbService.getChangeEditor(m)
                break;
            case simpleWbMessageType.viewportMess:
                viewportService.getFromServer(m)
                break;
            default:
                console.error('message Not Fond simpleWbMessage type "' + m.type + '"');

        }

        //this.transport.deliver(msg)
    },
    setViewport2(z: number, x: number, y: number) {
        console.warn('setViewport(z, x, y)', z, x, y)
    },
    setViewport() {
      /*  const c = this.wb.canvas
        console.warn('setViewport(z, x, y)', c.getZoom(), c.viewportTransform)*/
    },
    getBasicMessage(m: SimpleWbMessage) {
        (async () => {
            const zipData = m.zipData
            if(zipData && zipData.length > 0) {

               await DecompressBlob(zipData).then((value)=>{
                    //console.log(value)
                    m.data = value

                })
            }
            const m2 = JSON.parse(m.data);
            const msg = m2 as SyncMessage
            //  console.log(msg)
            if (!msg || typeof msg !== 'object' || m.sender === useUsersStore().me.id) return
            switch (msg.type) {
                case  "board:full-sync":
                    this.getSelectDoc(m, msg)
                    break;
                default:
                    this.handleBasicMessage(msg)

            }
        })();
        //console.log(m)


    },
    handleBasicMessage(m: SyncMessage) {
       // console.log(m)
        const store= useWhiteboardStore()

        store.handleRemoteMessage(m)
        //handleRemoteMessage(m)

       /* if (m.type == 'commit') {
            let t = wbMinify.maxify(m.entry);
            if (t) (m.entry as any).redo[0].objects[0] = t
        }*/
       // this.wb.handleMessage(m)
    },
    getSelectDoc(m: SimpleWbMessage, msg: SyncMessage) {
        console.log(m)
        viewportService.disableSendViewport = true;

        const store = useSimpleWbStore()
        store.manualEdit = false
        store.tmpDisable= true
        // if (!wb.wb) return;
        // wb.wb.setTool('pan')
        //simpleWb.wb.resetViewport()
        const docId = m.docId
        const fileId = m.fileId
        const file = fileService.getFileById(fileId) // useFileStore().files[fileId] // fileService.list[fileId];
        console.log(file);
        if(!file) return;
        wbService.activeFile = file as any
        store.activeFile = file as any
        store.pageSelected = Number(docId)
        wbService.activeDocID = docId
        wbService.activeFileId = fileId

       // this.wb.canvas.backgroundImage?.dispose()
        const f = wbService.activeFile;
        console.log(f)
        const wbStore= useWhiteboardStore()

        wbStore.handleRemoteMessage(msg)

        setTimeout(()=>{
            store.tmpDisable = false
            viewportService.disableSendViewport = false
        },1000)
        setTimeout(()=>{
           // viewportService.setByBound(300 , 300 , 1000 , 800)
        },3000)
        const  v = m.viewport
        if(v){
            useSimpleWbStore().viewportOwner= v.userId
            viewportService.serverViewport= v
            if(v.active  && useSimpleWbStore().syncMyViewportWithEditor) viewportService.setServerViewport()
            else  wbStore.fitAllToScreen()

        }

        /*if (f.ID == 0) {
            this.wb.handleMessage(msg).then(() => {
                wbService.onResize()
            })
        } else {
            let bgImage;
            let prefix = '';
            if (f.serverId !== '') prefix = '/fs/' + f.serverId;
            if (f.ext !== '.pdf') {
                bgImage = appData.host + prefix + '/upload/pdf/' + appData.meet.ID + '/' + f.pid + f.ext;
            } else {
                bgImage = appData.host + prefix + '/upload/pdf/' + appData.meet.ID + '/' + f.pid + '/' + f.prefix + wbService.activeDocID + '.png';
            }
            console.log(bgImage);
            let mm = document.createElement("img");//new HTMLImageElement();
            mm.src = bgImage;
            mm.onload = () => {
                let gg = new Image(mm);

                this.wb.canvas.backgroundImage = gg
                this.wb.handleMessage(msg).then(() => {
                    wbService.onResize()
                })
            }
        }*/


    },
    changePerm(oldPerm: boolean , newPerm: boolean) {
        if(oldPerm == newPerm) return;
        if(useLayoutMStore().mainPod.type != 'whiteboard') return;
        if (!newPerm ) {
          //  wb.wb.setTool('pan')
        }

    }


}
export default wb;