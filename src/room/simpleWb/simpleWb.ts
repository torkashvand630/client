import type {SyncMessage} from "@/room/simpleWb/types";
import type {Transport} from "@/room/simpleWb/core/transport.ts";
import {createTransport, resolveConnectionConfig} from "@/room/simpleWb/core/connection.ts";
import type {Whiteboard} from "@/room/simpleWb/core/whiteboard.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import {Canvas, Image, Point} from "fabric";
import {type SimpleWbMessage, simpleWbMessageType} from "@/model/model_pb.ts";
import fileService from "@/room/file/file/fileService.ts";
import {useSimpleWbStore} from "@/room/simpleWb/simpleWbStore.ts";
import {useFileStore} from "@/room/file/file/fileStore.ts";
import {wbService} from "@/room/simpleWb/wbService.ts";
import appData from "@/plugins/appData.ts";
import wbMinify from "@/room/simpleWb/minify.ts";
import minify from "@/room/simpleWb/minify.ts";
import {DecompressBlob} from "@/room/simpleWb/util.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";

//const transport: Transport
const simpleWb = {
    transport: {} as Transport,
    wb: {} as Whiteboard,
    canvas: Canvas,
    async connect() {
        const r = resolveConnectionConfig()
        console.log(r)
        //r.serverUrl='http://localhost:8080'
        const {transport} = await createTransport(r)
    },
    parse: function (m: SimpleWbMessage) {
        // console.log(m)
        // console.log(manager)

        if (m == null) return;
        switch (m.type) {
            case simpleWbMessageType.basic:
                this.getBasicMessage(m);
                break;
            case simpleWbMessageType.changeEditor:
                wbService.getChangeEditor(m)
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
        const c = this.wb.canvas
        console.warn('setViewport(z, x, y)', c.getZoom(), c.viewportTransform)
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
            if (!msg || typeof msg !== 'object' || msg.peer === useUsersStore().me.id) return
            switch (msg.type) {
                case "welcome":
                    this.getSelectDoc(m, msg)
                    break;
                default:
                    this.handleBasicMessage(msg)

            }
        })();
        //console.log(m)


    },
    handleBasicMessage(m: SyncMessage) {

       /* if (m.type == 'commit') {
            let t = wbMinify.maxify(m.entry);
            if (t) (m.entry as any).redo[0].objects[0] = t
        }*/
        this.wb.handleMessage(m)
    },
    getSelectDoc(m: SimpleWbMessage, msg: SyncMessage) {
        console.log(m)
        return;
        const store = useSimpleWbStore()
        store.manualEdit = false
        if (!simpleWb.wb) return;
        simpleWb.wb.setTool('pan')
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
        //const canvas = simpleWb.wb.canvas;
        // const center = new Point(canvas.getWidth() / 2, canvas.getHeight() / 2)
        // const left = canvas.viewportTransform[4]// canvas._offset.left
        // const top = canvas.viewportTransform[5]//canvas._offset.top
        // let selectedImage =
        //     document.querySelector("#my_img");
        this.wb.canvas.backgroundImage?.dispose()
        const f = wbService.activeFile;

        // if(msg.type=='welcome'){
        //     for(let i=0; i<msg.objects.length;i++){
        //         let t = minify.maxify22(msg.objects[i])
        //         if(t) msg.objects[i]=t
        //     }
        // }
        if (f.ID == 0) {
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
                // gg.top=  wbService.activeFile.height/3
                // gg.left= wbService.activeFile.width/3
                // let bg_img = new FabricObject()// fabric.Image("selectedImage");
                this.wb.canvas.backgroundImage = gg
                this.wb.handleMessage(msg).then(() => {
                    wbService.onResize()
                })
            }
        }


    },
    changePerm(oldPerm: boolean , newPerm: boolean) {
        if(oldPerm == newPerm) return;
        if(useLayoutMStore().mainPod.type != 'whiteboard') return;
        if (!newPerm ) {
            simpleWb.wb.setTool('pan')
        }

    }


}
export default simpleWb;