import {usePanelStore} from 'src/room/panelManager/panelStore';
import {useUsersStore} from 'src/room/users/usersStore';
import {type PanelController, PanelType, type StageController, StageType} from 'src/model/messaging_pb';
//import hub from 'src/room/plugins/hub';
import {useRtcStore} from 'src/room/webrtc/rtcStore';
import layout from 'src/room/layout/layout.ts';
import videoPlayer from 'src/room/player/videoPlayer';
import {useDesktopStreamingStore} from 'src/room/desktopStreaming/DesktopStreamingStore';
import {rtcRoom} from 'src/room/webrtc/rtcRoom.ts';
import {rtcManager} from 'src/room/webrtc/manager.ts';
//import {usePWbStore} from "src/room/whiteboard/wbStore.ts";
//import manager from "src/room/whiteboard/manager.ts";
import signalHelper from "src/room/plugins/signalHelper.ts";
import {useDiagramStore} from "src/room/diagram/diagramStore.ts";
import type {PodInstance, PodType} from "@/room/types/pod.ts";
import {getPod} from "@/room/layout/podRegistry.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";

//const layoutStore = useLayoutStore()

const panelManager = {
  onDesktopStreamingClick() {
    const us = useUsersStore();
    //panelStore.activePanel='Whiteboard'
    if (us.me.role === 0) return;
    const c = {} as PanelController
    c.activePanel = PanelType.DesktopStreaming;

    signalHelper.sendMessage("panelController" , c)

    // const messQ = {} as  MessageRequest
    // messQ.message.case = 'panelController';
    // messQ.message.value = c;
    // console.log(messQ);
    // hub.send(messQ);
  },

  onProfessionalWhiteboardIconClick() {
    const us = useUsersStore();

    if (us.me.role === 0) return;
    const c = {} as  PanelController
    c.activePanel = PanelType.WB;
    signalHelper.sendMessage("panelController" , c)
    // const messQ = {} as MessageRequest
    // messQ.message.case = 'panelController';
    // messQ.message.value = c;
    // console.log(messQ);
    // hub.send(messQ);
  },
  onDiagramIconClick() {
    const us = useUsersStore();
    if (us.me.role === 0) return;
    const c = {} as  PanelController
    c.activePanel = PanelType.Diagram;
    signalHelper.sendMessage("panelController" , c)

  },
  onStageSelected(pod : PodInstance) {
    let t = pod.type;
    console.log(t)
    const s : StageType = StageType[t as keyof typeof StageType] // t as  unknown as StageType;
    console.log(s)

    const us = useUsersStore();
    if (us.me.role === 0) return;
    const c = {} as  StageController
    c.ActiveStage = s;
    signalHelper.sendMessage("StageController" , c)

  },
  parseStageMessage: function (m: StageController): any {
    if (m == null) return;
    const a = m.ActiveStage;
   console.warn(a)


    this.parseStage(a)

  },
  parseStage: function (a: StageType): any {
    const ls = useLayoutMStore()
    if(ls.mobilePod?.type !=='diagram' && a == StageType.diagram){
      useDiagramStore().model.pageId="noSelect"
    }
    const  pod : PodInstance = getPod( StageType[a] as PodType)
    useLayoutMStore().setMainPod(pod)

  },
  onConferenceIconClick() {
    const us = useUsersStore();
    //  panelStore.activePanel='Conference'//'conference'
    //  layoutStore.webrtcPosition=2
    if (us.me.role === 0) return;
    const c = {} as  PanelController
    c.activePanel = PanelType.Conference;
    signalHelper.sendMessage("panelController" , c)
    // const messQ = {} as  MessageRequest
    // messQ.message.case = 'panelController';
    // messQ.message.value = c;
    // console.log(messQ);
    //
    // hub.send(messQ);
  },
  onScreenIconClick() {
    const panelStore = usePanelStore();
    panelStore.activePanel = PanelType.ScreenShare; //'conference'
  },

  parse: function (a: PanelType): any {
    switch (a) {
      case PanelType.Conference:
        this.activeConferenceFromServer();
        break;
      case PanelType.Office:
        this.activeOfficeFromServer();
        break;
      case PanelType.Player:
        this.setPlayerPanel();
        break;
      case PanelType.DesktopStreaming:
        this.setDesktopStreamingPanel();
        break;
      case PanelType.WB:
        this.setProfessionalWhiteboardPanel();
        break;
      case PanelType.Diagram:
        this.activeDiagramFromServer();
        break;
      default:
        return;
    }
  },

  parseMessage: function (m: PanelController): any {
    if (m == null) return;
    const a = m.activePanel;
    const panelStore = usePanelStore();
    if(panelStore.activePanel == PanelType.WB && a != PanelType.WB){
      //usePWbStore().manualEdit=false;
      //manager.setReadOnly()
    }
    if(panelStore.activePanel != PanelType.Diagram && a == PanelType.Diagram){
      useDiagramStore().model.pageId="noSelect"
    }
    this.parse(a);
  },

  setProfessionalWhiteboardPanel() {
    const panelStore = usePanelStore();
    panelStore.activePanel = PanelType.WB;
    panelStore.prevPanel = PanelType.WB;
    layout.resizeEvent();
    this.disableScreen();
  },

  setDesktopStreamingPanel() {
    const panelStore = usePanelStore();
    console.log(useDesktopStreamingStore().model);
    panelStore.activePanel = PanelType.DesktopStreaming;
    panelStore.prevPanel = PanelType.DesktopStreaming;
    layout.resizeEvent();
    this.disableScreen();
  },

  setPlayerPanel() {
    const panelStore = usePanelStore();
    panelStore.activePanel = PanelType.Player;
    panelStore.prevPanel = PanelType.Player;
    const  pod : PodInstance = getPod("player")
    useLayoutMStore().setMainPod(pod)
    //layout.resizeEvent();
    //this.disableScreen();
  },

  activeOfficeFromServer: function () {
    this.setOfficePanel();
    //this.disableScreen();
    videoPlayer.dispose();
  },
  setOfficePanel() {
    const panelStore = usePanelStore();
    panelStore.activePanel = PanelType.Office;
    panelStore.prevPanel = PanelType.Office;

    const  pod : PodInstance = getPod("office")
    useLayoutMStore().setMainPod(pod)
    //layout.resizeEvent();
  },

  setDiagramPanel() {
    const panelStore = usePanelStore();
    panelStore.activePanel = PanelType.Diagram;
    panelStore.prevPanel = PanelType.Diagram;
    layout.resizeEvent();
  },
  activeDiagramFromServer: function () {
    this.setDiagramPanel();
    this.disableScreen();
    videoPlayer.dispose();
  },
  activeConferenceFromServer: function () {
    this.setConferencePanel();
    this.disableScreen();
    videoPlayer.dispose();
  },
  setConferencePanel() {
    // this.activePanel = ActivePanelType.Conference
    // this.oldPanel = ActivePanelType.Conference
    const panelStore = usePanelStore();
    panelStore.activePanel = PanelType.Conference;

    panelStore.prevPanel = PanelType.Conference;

    // document.body.classList.remove('whiteboard')
    // document.body.classList.remove('screen')
    // document.body.classList.add('Conference')
    layout.resizeEvent();
    // const BestLayoutCal = layout.DefaultLayout.getBestLayout()
    // const defLayout = layout.appLayout.layoutID
    // let bestLayout = defLayout
    //
    // if (BestLayoutCal.id === 1) bestLayout = 3
    // if (bestLayout !== defLayout) layout.appLayout.changLayout(bestLayout)
    // rtcStore.setVideoElementSize()
  },

  setScreenEnable() {
    const rtcStore = useRtcStore();
    const panelStore = usePanelStore();
   // videoPlayer.dispose();
    panelStore.activePanel = PanelType.ScreenShare;

   // layout.resizeEvent();
    // document.body.classList.remove('whiteboard')
    // document.body.classList.remove('Conference')
    // document.body.classList.add('screen')
   // rtcStore.setVideoElementSize();
  },

  ReternFromScreenShare() {
    const panelStore = usePanelStore();
    // panelStore.activePanel = panelStore.prevPanel
   // this.parse(panelStore.prevPanel);
  },

  disableScreen() {
    rtcManager.removeScreenShare();

    rtcRoom.disableScreen();
  },
};
export default panelManager;
