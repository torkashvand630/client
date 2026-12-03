import type { MessageRequest, MessageResponse } from 'src/model/messaging_pb';
import   { MessageRequestSchema, MessageResponseSchema } from 'src/model/messaging_pb';
import meet from '../plugins/meet';

import chatService from "src/room/chat/chatService.ts";
import videoPlayer from 'src/room/player/videoPlayer';
//import desktopStream from "src/room/desktopStreaming/desktopStream.ts";
import userManager from 'src/room/users/userManager';
import permissionService from 'src/room/users/permissionService';
import panelManager from 'src/room/panelManager/panelManager';
 import fileService from '@/room/file/file/fileService.ts';
 import quiz from 'src/room/quiz/quiz';
import officeFileService from "@/room/file/office/fileService.ts";
import raiseHand from "@/room/components/toolbar/raiseHand/raiseHand.ts";
 import control from 'src/room/control/control';
//import pwaService from "src/room/whiteboard/pwaService.ts";
import chatReactionService from "src/room/chat/chatReaction.ts";
import userReactionService from "@/room/components/toolbar/userReaction/userReactionService.ts";
import activity from "src/room/plugins/activity.ts";
import signalHelper from "src/room/plugins/signalHelper.ts";
//import { BinaryReader, BinaryWriter } from "@bufbuild/protobuf/wire";
import { create, fromBinary, toBinary, toJson , fromJson} from "@bufbuild/protobuf";
import diagram from "src/room/diagram/diagram.ts";
import simpleWb from "@/room/simpleWb/simpleWb.ts";
import {useSimpleNoteStore} from "@/room/note/simpleNpteStore.ts";
import linkService from "@/room/weblink/linkService.ts";
import qaService from "@/room/weblink/qaService.ts";
import wb from "src/room/wb/wb.ts"



const hub: {
  renderMeetData: boolean;
  messageQueue: { mess: MessageResponse }[];
  HandleData(ev: any): any;
  perParse(m: MessageResponse): any;
  parse(m: MessageResponse): any;
  //send2(m: MessageRequest): Promise<boolean|undefined>;
  send222(m: MessageRequest): boolean;
} = {
  renderMeetData: false,
  messageQueue: [],
  HandleData(ev: any) {
    //console.log(ev.data)
    if (ev == undefined) return;
    if (ev.data == undefined) return;
    //let resp: MessageResponse;
    // if (appData.config.socketUseJson) resp = MessageResponse.fromJson(ev.data);
    // else resp = MessageResponse.fromBinary(new Uint8Array(ev.data));
    const resp = fromBinary(MessageResponseSchema, ev.data);
    if (resp == undefined) {
      console.error('could not parse message');
      return;
    }

    this.perParse(resp);
  },

  perParse(m: MessageResponse): any {

    if (this.renderMeetData) {
      this.parse(m);
      return;
    }
    switch (m.message.case) {
      case 'meetStatus':
        this.parse(m);
        break;
      case 'meetControl':
        this.parse(m);
        break;
      default:
        this.messageQueue.push({ mess: m });
        break;
    }
  },

  parse: function (m: MessageResponse) {
    //  console.warn(m)

    switch (m.message.case) {
      case 'chatMessage':
        activity.set()
        chatService.parse(m.message.value);
        break;
      case 'ChatListReactionResponse':
        activity.set()
        chatReactionService.getList(m.message.value);
        break;
      case 'meetStatus':
        meet.init(m.message.value);
        break;
      case 'newParticipant':
        userManager.newUser(m.message.value);
        break;
      case 'removeUser':
        userManager.removeUser(m.message.value);
        break;
      case 'setPermission':
        activity.set()
        permissionService.getPermission(m.message.value);
        break;
      case 'changeRole':
        activity.set()
        permissionService.getChangeRole(m.message.value);
        break;
      case 'fileList':
        activity.set()
        fileService.setFileList(m.message.value.fileList);
        break;
      case 'officeFileList':
        activity.set()
        officeFileService.setFileList(m.message.value.fileList);
        break;
      case 'officeFileSelect':
        activity.set()
        officeFileService.getSelectFile(m.message.value);
        break;
      case 'VideoPlayerDto':
        videoPlayer.SetVideoPlayerDto(m.message.value);
        break;
      case 'VideoPlayerStatus':
        videoPlayer.GetVideoPlayerStatus(m.message.value);
        break;
      case 'quizCreate':
        activity.set()
        quiz.getQuizCreate(m.message.value);
        break;
      case 'quizAnswer':
        activity.set()
        quiz.getAnswer(m.message.value);
        break;
      case 'QuizUtils':
        quiz.parseQuizUtils(m.message.value);
        break;
      case 'DesktopStreamMSG':
        //desktopStream.parse(m.message.value);
        break;
      case 'panelController':
        activity.set()
        panelManager.parseMessage(m.message.value);
        break;
      case 'StageController':
        activity.set()
        console.log(m.message.value);
        panelManager.parseStageMessage(m.message.value);
        break;
      case 'raiseHand':
        activity.set()
        raiseHand.receive(m.message.value);
        break;
      case 'UserReactionResponse':
        activity.set()
        userReactionService.receive(m.message.value);
        break;
      case 'meetControl':
        control.parse(m.message.value);
        break;
      case 'ProfessionalWhiteboard':
        activity.set()
        //pwaService.parse(m.message.value);
        break;
      case 'ChatList':
        activity.set()
        chatService.getChatList(m.message.value);
        break;
      case 'DiagramMessageResponse':
        diagram.parse(m.message.value);
        break;
      case 'SimpleWbMessage':
        wb.parse(m.message.value);
        break;
      case 'NoteMsg':
        useSimpleNoteStore().parse(m.message.value);
        break;
      case 'WebLinkMessage':
        linkService.parse(m.message.value);
        break;
      case 'QaPodMessage':
        qaService.parse(m.message.value);
        break;
      default:
        console.error('message case not found : ' + m.message);
        return;
    }
  },

 //  async send2(m: MessageRequest):Promise<boolean| undefined> {
 //    //  console.log(m)
 //    let msg: any;
 //    if (appData.config.socketUseJson) msg = m.toJson();
 //    else msg = m.toBinary();
 //
 // //  return  await signal.send(msg);
 //  },
   send222(m: MessageRequest):boolean {
     // activity.set()
    //  console.log(m)
    // let msg: any;
    // if (appData.config.socketUseJson) msg = m.toJson();
    // else msg = m.toBinary();

    return   signalHelper.send(m);
  },
};
export default hub;
