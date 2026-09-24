import { PanelType, type MeetStatus } from 'src/model/messaging_pb';
import appData from 'src/plugins/appData';
import hub from 'src/room/plugins/hub';
import userManager from 'src/room/users/userManager';
import { useUsersStore } from 'src/room/users/usersStore';
import panelManager from 'src/room/panelManager/panelManager';
import { useJoinStore } from 'src/room/join/joinStore';
import { useSettingsStore } from 'src/room/settings/settingsStore';
import videoPlayer from 'src/room/player/videoPlayer';
import { rtcRoom } from 'src/room/webrtc/rtcRoom.ts';
import recordService from "src/room/record/record.ts";
// import timerService from "src/room/component/appTimer/appTimer.ts";
// import manager from "src/room/professionalWhiteboard/manager.ts";
// import officeFileService from 'src/room/office/fileService';
// import fileService from 'src/room/file/fileService';
import desktopStream from "src/room/desktopStreaming/desktopStream.ts";
//import {useLocalStore} from "src/stores/localStore.ts";
import officeFileService from "@/room/file/office/fileService.ts";
import quiz from "src/room/quiz/quiz.ts";
import fileService from "@/room/file/file/fileService.ts";
//import manager from "src/room/whiteboard/manager.ts";
import activity from "src/room/plugins/activity.ts";
import diagram from "src/room/diagram/diagram.ts";
import diagramFrame from "src/room/diagram/diagramFrame.ts";

import {useSimpleNoteStore} from "@/room/note/simpleNpteStore.ts";
import linkService from "@/room/weblink/linkService.ts";
import qaService from "@/room/weblink/qaService.ts";

const meet: {
  init(m: MeetStatus): any;
} = {
  init(m: MeetStatus): any {
    //useLocalStore().init()
    const us = useUsersStore();
    hub.renderMeetData = false;
   // console.log("DiagramModel?.pageId",m.DiagramModel?.pageId);
    console.log(m);

    appData.meet.ID = m.meetId;
    useSettingsStore().meetName = m.meetTitle;
    useSettingsStore().meetID = m.meetId;
    if(m.ClientConfig) useSettingsStore().clientConfig=m.ClientConfig;
    rtcRoom.videoCountLimit=m.ClientConfig?.MaxVideoCount || 3
    recordService.initModel(m.RecorderState)

    if (m.participant) {
      us.me = m.participant;
      //manager.myID=m.participant.id
      if(m.participant.permission)
      us.perm=m.participant.permission
    }


    if (m.permission) userManager.DefaultPermission = m.permission;
    userManager.setUserList(m.userList);
    if (m.DesktopStreamingDto) desktopStream.initModel(m.DesktopStreamingDto);

    if (m.OfficeFileDto) officeFileService.setBaseDto(m.OfficeFileDto);
    if(m.NoteMsg) useSimpleNoteStore().initData(m.NoteMsg)
    if(m.WebLinkDto) linkService.initData(m.WebLinkDto);
    if(m.QaPodDto) qaService.initData(m.QaPodDto);
    panelManager.parse(m.activePanel);
    panelManager.parseStage(m.ActiveStage);
    fileService.setFileList(m.fileList);
    if (m.DiagramModel ) diagram.initModel(m.DiagramModel);
    if (m.VideoPlayerDto) videoPlayer.GetFirstVideoPlayerDto(m.VideoPlayerDto);
     if (m.quiz) quiz.initModel(m.quiz, false);

    // timerService.init()
    // // whiteboard.resizeBoard(true)

    rtcRoom.setTokenAndUrl(m.mediaServer, m.token);
    rtcRoom.connectWebrtc();
    useJoinStore().showJoinPanel = false;
    hub.renderMeetData = true;
    console.log(hub.messageQueue);
    while (hub.messageQueue.length > 0) {
      const m = hub.messageQueue.shift();
      console.error(m);
      if (m) hub.parse(m.mess);
    }
    activity.setInterval()

    console.warn('load complate');
    diagramFrame.init()

    // appData.appStatus = 3
  },
};

export default meet;
