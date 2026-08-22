import type {DesktopStreamMSG} from "src/model/model_pb.ts";
import {useDesktopStreamingStore} from "src/room/desktopStreaming/DesktopStreamingStore.ts";
//import {RecorderState} from "src/model/recorder_pb.ts";
import {useRecordStore} from "src/room/record/recordStore.ts";
import type {DesktopStreamingDto} from "src/model/model_pb.ts";
import {useJoinStore} from "src/room/join/joinStore.ts";

const desktopStream = {
    initModel(m : DesktopStreamingDto) {
        console.log(m)
        if(m==null) return
        const ds =useDesktopStreamingStore()
        ds.model=m
        ds.tmpSelectedImage=m.activeImage
        if(useJoinStore().param.log) ds.model.url+="&log=1"
    },
    parse(m: DesktopStreamMSG){
        if (!m) return
        console.log(m)
        const ds =useDesktopStreamingStore()
        ds.model.isActive=true
        ds.model.activeImage=m.Image
        ds.tmpSelectedImage=m.Image
        ds.forceReloadNum++
    }
}
export  default  desktopStream
