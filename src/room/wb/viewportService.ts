import {useWhiteboardStore} from "@/room/wb/stores/whiteboard.ts";
import {getObjectWorldBounds} from "@/room/wb/utils/geometry.ts";
import {wbService} from "@/room/wb/wbService.ts";
import {

    type SimpleWbMessage,
    simpleWbMessageType,
    type Viewport,

} from "@/model/model_pb.ts";
import signalHelper from "@/room/plugins/signalHelper.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";

import {useSimpleWbStore} from "@/room/wb/simpleWbStore.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";

export const viewportService = {
    sendViewportId: 0,
    disableSendViewport: false,
    lastViewport: {} as any,
    lastBound: {} as any,
    lastSendTime: Date.now(),
    serverViewport: {} as any,

    calBound(){
        const store = useWhiteboardStore()
        console.warn(store.viewport)
        const s = store.viewport.scale
        let vv = {
            x: -store.viewport.x / s,
            y: -store.viewport.y / s,
            width: store.stageSize.width / s,
            height: store.stageSize.height / s,
            x2: -store.viewport.x / s + store.stageSize.width / s,
            y2: -store.viewport.y / s + store.stageSize.height / s
        }

        console.log(vv)
        let mmm = 20000

        let objs = {
            minX: mmm,
            minY: mmm,
            maxX: -mmm,
            maxY: -mmm,
        }
        /*  let minX = mmm
          let minY = mmm
          let maxX = -mmm
          let maxY = -mmm*/

        for (const obj of store.objects) {
            const b = getObjectWorldBounds(obj, store.objectsMap)
            const x = b.x
            const y = b.y
            const x2 = b.x + b.width
            const y2 = b.y + b.height
            if (x > vv.x2 || x2 < vv.x || y > vv.y2 || y2 < vv.y) {
                //  console.log('out obj' , obj)
                continue;
            }
            if (b.x < objs.minX) objs.minX = b.x
            if (b.y < objs.minY) objs.minY = b.y
            if (b.x + b.width > objs.maxX) objs.maxX = b.x + b.width
            if (b.y + b.height > objs.maxY) objs.maxY = b.y + b.height
        }
        console.log('objs', objs)


        const ff = {
            x: Math.max(objs.minX, vv.x),
            y: Math.max(objs.minY, vv.y),
            x2: Math.min(objs.maxX, vv.x2),
            y2: Math.min(objs.maxY, vv.y2),
        }
        console.log('ff: ', ff)

        const f = useSimpleWbStore().activeFile
        if (f.ID > 0) {
            let bgView = {
                x: Math.max(0, vv.x),
                y: Math.max(0, vv.y),
                x2: Math.min(f.width, vv.x2),
                y2: Math.min(f.height, vv.y2),
            }
            ff.x = Math.min(ff.x, bgView.x)
            ff.y = Math.min(ff.y, bgView.y)
            ff.x2 = Math.max(ff.x2, bgView.x2)
            ff.y2 = Math.max(ff.y2, bgView.y2)
        }

        ff.x = Math.round(ff.x);
        ff.y = Math.round(ff.y);
        ff.x2 = Math.round(ff.x2);
        ff.y2 = Math.round(ff.y2);
        return ff
    },

    calMyViewport() {
        console.warn('calViewport');
        const ff = this.calBound();

        if (!this.isChange(ff.x, ff.y, ff.x2, ff.y2)) {
            console.log('no change')
            return
        }


        this.lastViewport.x = Math.round(ff.x);
        this.lastViewport.y = Math.round(ff.y);
        this.lastViewport.w = Math.round(ff.x2);
        this.lastViewport.h = Math.round(ff.y2);
        console.log(this.lastViewport);
        this.lastViewport.fileId = wbService.activeFileId;
        this.lastViewport.docId = wbService.activeDocID;

        this.handleViewport()
    },

    handleViewport() {
        this.lastSendTime = Date.now();
        let v = this.lastViewport


        // if (!this.isChange(v.x, v.y, v.w, v.h)) return;

        const mess = {
            type: simpleWbMessageType.viewportMess,
            viewport: {
                active: true,
                fileId: wbService.activeFileId,
                docId: wbService.activeDocID,
                userId: "useUsersStore().me.id",
                x: Number(v.x),
                y: Number(v.y),
                w: Number(v.w),
                h: Number(v.h),
                changeOwner: false,
            } as Viewport,
            sender: useUsersStore().me.id
        } as SimpleWbMessage

        console.log(mess);
        signalHelper.sendMessage("SimpleWbMessage", mess)
        //wbBridge.sendToServer(mess);
    },
    viewportDomChang() {
        if(document.hidden) return;
        if (this.disableSendViewport) return;
        if(useLayoutMStore().mainPod.type!='whiteboard') return;
        // if(useWhiteboardStore().readOnly) return;
        if (useSimpleWbStore().viewportOwner != useUsersStore().me.id) {
            return;
        }
        let id = this.sendViewportId + 1;
        this.sendViewportId = id;

        setTimeout(() => {
            if (this.disableSendViewport) return;
            if (id == this.sendViewportId) {
                this.calMyViewport();
                return;
            }
            const t = Date.now() - this.lastSendTime;
            const ms = Math.floor(t / 1000)
            if (ms > 2) {
                this.calMyViewport();
            }

        }, 1000)
    },

    setByBound(x: number, y: number, x2: number, y2: number) {
        const contentW = Math.max(80, x2 - x)
        const contentH = Math.max(80, y2 - y)

        const padLeft = 0
        const padRight = 0
        const padTop = 0
        const padBottom = 0

        const store = useWhiteboardStore()

        const availW = Math.max(200, store.stageSize.width - padLeft - padRight)
        const availH = Math.max(160, store.stageSize.height - padTop - padBottom)

        const nextScale = Math.min(2, Math.max(0.12, Math.min(availW / contentW, availH / contentH)))
        const worldCenterX = x + contentW / 2
        const worldCenterY = y + contentH / 2
        const screenCenterX = padLeft + availW / 2
        const screenCenterY = padTop + availH / 2

        store.setViewport({
            scale: nextScale,
            x: screenCenterX - worldCenterX * nextScale,
            y: screenCenterY - worldCenterY * nextScale
        })
    },
    getFromServer(m: SimpleWbMessage) {
        console.log(m)
        if(useLayoutMStore().mainPod.type!='whiteboard') return;
        const v = m.viewport as Viewport
        if (!v) return;

      //  this.getViewport(v)
        if (v.changeOwner) {
            useSimpleWbStore().viewportOwner = v.userId
            if(v.userId == '' ) {
                this.serverViewport.active = false
                if(useSimpleWbStore().syncMyViewportWithEditor){
                    useWhiteboardStore().fitAllToScreen()
                }
            }

            return v
        }
        this.serverViewport = v
        if (m.sender == useUsersStore().me.id) {
            return
        }
        if (!useSimpleWbStore().syncMyViewportWithEditor) return
        this.setServerViewport()

    },
    getViewport(v: any) {

    },
    setServerViewport() {
        const v = this.serverViewport
        this.setByBound(v.x, v.y, v?.w, v?.h)
    },
    isChange(x: number, y: number, w: number, h: number) {
        let v = this.serverViewport;
        if (!v) return true;
        if (v.docId != wbService.activeDocID || v.fileId != wbService.activeFile.ID) return true;
        if (!v.x) return true;
        let b = false;
        const l = 10;
        if (x > v.x + l || x < v.x - l) b = true;
        if (y > v.y + l || y < v.y - l) b = true;
        if (h > v.h + l || h < v.h - l) b = true;
        if (w > v.w + l || w < v.w - l) b = true;
        // console.log(v)
        // console.log(x, y, w, h)
        // console.error('isChange', b);
        return b

    },
    changeViewportOwnerBtnClick() {
        const mess = {
            type: simpleWbMessageType.viewportMess,
            viewport: {
                active: true,
                fileId: wbService.activeFileId,
                docId: wbService.activeDocID,
                userId: "useUsersStore().me.id",
                changeOwner: true,
            } as Viewport,
            sender: useUsersStore().me.id
        } as SimpleWbMessage

        console.log(mess);
        signalHelper.sendMessage("SimpleWbMessage", mess)
    },
    syncMyViewportBtnClick() {
        useSimpleWbStore().syncMyViewportWithEditor = !useSimpleWbStore().syncMyViewportWithEditor;
        if(!useSimpleWbStore().syncMyViewportWithEditor) {
            useWhiteboardStore().fitAllToScreen()
        }else {
            if(this.serverViewport.active) {
                this.setServerViewport()
            }
        }
    }
}