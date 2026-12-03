import {useDiagramStore} from "src/room/diagram/diagramStore.ts";
import {type DiagramMessage, DiagramMessageType, PwaMessageType, type WbMessage} from "src/model/model_pb.ts";
import diagram from "src/room/diagram/diagram.ts";
import {useSettingsStore} from "src/room/settings/settingsStore.ts";
import {useUsersStore} from "src/room/users/usersStore.ts";
import {usePanelStore} from "src/room/panelManager/panelStore.ts";
import {PanelType} from "src/model/messaging_pb.ts";
import {useUiLayout} from "src/stores/useUiLayout";
import appData from "src/plugins/appData.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";

const diagramFrame = {
    isInitialized: false,
    init() {
        if (this.isInitialized) return;
        this.isInitialized = true;
        console.log("diagramFrame.init()");
        window.addEventListener("message", (event) => {

           // if (event.origin !== useDiagramStore().model.host) return;
           // console.log(event)
            this.parse(event.data);
            // …
        }, false);
    },
    parse(m: any) {
      //  console.log(m);

        if (!m.type) return;
        switch (m.type) {
            case "getInfo":
                this.sendInfoToIframe()
                break;
            case "getPageId":
                this.sendPageIdToIframe()
                break;
            case "selectPage":
                this.selectPage(m)
                break;
            default:
                break;
        }

    },
    sendInfoToIframe() {
        const {  isDarkMode } = useUiLayout();

        let info = {
            type:"setInfo",
            roomId: useSettingsStore().meetID,
            username: useUsersStore().me.name,
            perm : useUsersStore().perm.diagram,
            role : useUsersStore().me.role,
            isDark: isDarkMode.value,
            server:  appData.host +"/yjsws" , // useDiagramStore().model.server
            drawIoFilePath: appData.host +"/diagram/"
        }
        console.log(info);
        this.sendMessage(info);
    },
    sendPageIdToIframe() {
        console.log("sendPageIdToIframe()");
        let msg ={
            type:"setPageId",
            pageId: useDiagramStore().model.pageId,
        }
        this.sendMessage(msg);
    },
    sendMessage(msg: any) {
        const iframe = document.getElementById('diagramIframe') as HTMLIFrameElement;
        if (iframe) {
            iframe.contentWindow?.postMessage(msg, '*');
        }
    },
    selectPage(m : any){
        console.log("selectPage()" , m);
        const pageId = m.pageId;
        if(pageId == useDiagramStore().model.pageId) return;

        const mess = {
            type: DiagramMessageType.selectPage,
            pageId: pageId,
        } as DiagramMessage;
        diagram.sendToServer(mess);
    },

    sendPermToChild(){
        //if(usePanelStore().activePanel != PanelType.Diagram) return;
        if(useLayoutMStore().mainPod.type != 'diagram') return;
        console.log("sendPermToChild()" );
        let info = {
            type:"setPerm",
            perm : useUsersStore().perm.diagram,
        }
        this.sendMessage(info);
    },
    sendDarkModeToChild(){
        //if(usePanelStore().activePanel != PanelType.Diagram) return;
        if(useLayoutMStore().mainPod.type != 'diagram') return;
        const {  isDarkMode } = useUiLayout();
        console.log("sendDarkModeToChild()" );
        let info = {
            type:"setDarkMode",
            isDark : isDarkMode.value,
        }
        console.log("sendDarkModeToChild()" , info);
        this.sendMessage(info);
    },
}
document.addEventListener("DOMContentLoaded", (event) => {
    console.log("diagramFrame.init()");
    diagramFrame.init()
})
export default diagramFrame;