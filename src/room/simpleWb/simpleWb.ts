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
        //console.log(m)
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
        //console.log(m)
        const m2 = JSON.parse(m.data);
        const msg = m2 as SyncMessage
        //  console.log(msg)
        if (!msg || typeof msg !== 'object' || msg.peer === useUsersStore().me.id) return
        switch (msg.type) {
            case "welcome":
                this.getSelectDoc(m, msg)
                break;
            default:
                this.wb.handleMessage(msg)

        }

    },
    getSelectDoc(m: SimpleWbMessage, msg: SyncMessage) {
        const store = useSimpleWbStore()
        store.manualEdit = false
        if (!simpleWb.wb) return;
        simpleWb.wb.setTool('pan')
        //simpleWb.wb.resetViewport()
        const docId = m.docId
        const fileId = m.fileId
        const file = useFileStore().files[fileId] // fileService.list[fileId];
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


}
export default simpleWb;