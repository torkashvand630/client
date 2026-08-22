import {useRtcStore} from "src/room/webrtc/rtcStore.ts";
import {usePanelStore} from "src/room/panelManager/panelStore.ts";
import {PanelType} from "src/model/messaging_pb.ts";

const activity = {
    lastActivity: Date.now(),
    interval: null as any,
    disable: true,

    set() {
        if (this.disable) return;
        this.lastActivity = Date.now();
       // console.error(this.lastActivity);
    },
    setInterval() {
        this.disable = true;
        setTimeout(() => {
            this.disable = false;
        }, 10 * 1000)
        if (this.interval) return
        this.lastActivity = Date.now();
        this.interval = setInterval(() => {
            console.log('lastActivity');
            const t = Date.now() - this.lastActivity;
            const ms = Math.floor(t / 1000)
            console.log('lastActivity', ms);
            if (ms > 10 * 60) {
                console.error('last activity');
                let tmpActivity = false;
                let size = useRtcStore().users.size
                if (size > 0) tmpActivity = true;
                if (useRtcStore().screenVideoTrack) tmpActivity = true;

                let a = usePanelStore().activePanel;
                if (a != PanelType.Conference && a != PanelType.WB) tmpActivity = true;
                if(tmpActivity) {
                    this.lastActivity = Date.now();
                    return;
                }else {
                    window.location.reload();
                }


            }


        }, 200 * 1000)
    }
}
export default activity