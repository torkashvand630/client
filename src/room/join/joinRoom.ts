import { useJoinStore } from 'src/room/join/joinStore';
import { api } from 'src/boot/axios';
// import {Notify} from "quasar";
import appData from 'src/plugins/appData';
// import signalMessage from "src/room/plugins/signalMessage";
// import urlParser from "src/plugins/urlParser";
import signal from 'src/room/plugins/signal';
import { useLocalStore } from 'src/stores/localStore';
import blockMeet from 'src/room/plugins/blockMeet';
import type { MeetInfo } from 'src/model/model_pb.ts';
import type { MeetInfoResponse } from 'src/model/aqiModel_pb.ts';
import type {
  ChatListRequest,
  GetParticipantRequest,
  GetParticipantResponse,
  JoinByLatestInfoRequest, JoinByLatestInfoResponse,
  JoinRequest,
  JoinResponse
} from 'src/model/aqiModel_pb';
import {JoinByLatestInfoRequestSchema} from "src/model/aqiModel_pb.ts";
import {create, fromBinary, toBinary, toJson, fromJson, toJsonString} from "@bufbuild/protobuf";
import {useUsersStore} from 'src/room/users/usersStore';

import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import urlParser from "src/plugins/urlParser";
// import { Notify } from 'quasar';
// import { evaCloseCircle } from '@quasar/extras/eva-icons';

// export class meetInfo {
//   AdminNeedPass: boolean = true
//   ID: number = 0
//   Message: string = ''
//   Status: string = ''
//   Title: string = ''
//   UserNeedPass: boolean = true
// }
export class latestJoinInfo{
  enable:string;
  userName:string;
  userPid:string;
  password:string;
  role:number;

  constructor(enable: string, userName: string, userPid: string, password: string, role: number) {
    this.enable = enable;
    this.userName = userName;
    this.userPid = userPid;
    this.password = password;
    this.role = role;
  }

}
export const joinRoom = {

  initJoinPanel(){
    const t = useLocalStore().get;
    const joinStore = useJoinStore();
    joinStore.message = '';
    joinStore.showJoinBtn = false;
    if (joinStore.param.userPID != '') {
      // joinStore.showJoinBtn=true
      // if (joinStore.param.directJoin  ) {
      //   this.join()
      // }
      this.GetParticipant();

      return;
    }
    if (blockMeet.isBlock(joinStore.param.meetID)) {
      joinStore.showJoinBtn = false;
      joinStore.message = 'blockUserMsg';
      return;
    }
    if(this.loadLatestJoinInfo()){

      this.joinByLatestInfo()
      return;
    }
    this.GetMeetInfo()
  },
  GetMeetInfo() {
    const joinStore = useJoinStore();

    const body = {
      Secret: '',
      Type: 'GetMeetInfo',
      Data: {
        ID: joinStore.param.meetID,
      },
    };

    api
      .post('/api', body)
      .then(function (response: any) {
        console.warn(response);

        const data = response.data as MeetInfoResponse;

        switch (data.Status) {
          case 'ok':

            const meet = data// satisfies MeetInfo; // meetInfo = Object.assign(new meetInfo(), data)
            // if(!meet) return;

            joinStore.meet = meet;
            if (joinStore.param.directJoin) {
              joinRoom.join();
            }
            // if(urlParser.param.role===false){
            //   joinStore.param.role=1
            // }
            joinStore.showJoinBtn = true;
            joinStore.showFormInput = true;
            return;
          case 'UserCountLimit':
            joinStore.message = 'UserCountLimit';
            return;
          case 'notExist':
            joinStore.message = 'meet_not_exist';
            return;
          case 'MeetIsDelete':
            joinStore.message = 'MeetIsDelete';
            joinStore.showJoinBtn = false;
            return;
          default:
            return;
        }
      })
      .catch(function (error: any) {
        console.log(error);
      });
  },

  join() {
    const joinStore = useJoinStore();
    joinStore.disableJoinBtn = true;
    joinStore.submitting = true;
    joinStore.message = '';
    if (joinStore.param.userPID != '') {
      signal.connect(joinStore.param.userPID, joinStore.meet.ID);
      return;
    }
    if (joinStore.latestJoinInfoEnable ) {
        signal.connect(joinStore.latestJoinInfo.PID, joinStore.param.meetID);
      return;
    }
    if (joinStore.meet.ID == 0) {
      joinStore.disableJoinBtn = false;
      joinStore.submitting = false;
      return
    }
    if (joinStore.param.userName == '') {
      joinStore.disableJoinBtn = false;
      joinStore.submitting = false;
      return
    }

    const reqData = {
      MeetID: joinStore.meet.ID,
      UserName: joinStore.param.userName,
      Pass: joinStore.param.password,
      JoinRole: joinStore.param.role,
    } as JoinRequest;
    const body = {
      Secret: '',
      Type: 'Join',
      Data: reqData,
    };



    const t = useLocalStore().get;
    api
      .post('/api', body)
      .then(function (response: any) {
        joinStore.submitting = false;

        const data = response.data as JoinResponse;
        console.log(data);

        switch (data.Status) {
          case 'ok':
            appData.personID = data.PID;
            joinRoom.setLatestJoinInfo(data.PID)
            signal.connect(appData.personID, joinStore.meet.ID);
            return;
          case 'wrongPassword':
            console.log("wrongPassword");

           // useBasicToast().message= {value: useLocalStore().get('password_not_match') , type: 'error'}
            useBasicToast().message.type='error';
            useBasicToast().message.value=useLocalStore().get('password_not_match')

            //joinStore.message = 'password_not_match';
            joinStore.disableJoinBtn = false;
            joinStore.submitting = false;
            return;
          default:
            joinStore.disableJoinBtn = false;
            joinStore.submitting = false;
            return;
        }
      })
      .catch(function () {
        joinStore.submitting = false;
        joinStore.disableJoinBtn = false;
      });
  },

  GetParticipant() {
    const joinStore = useJoinStore();
    joinStore.message = '';
    joinStore.showJoinBtn = false;
    if (joinStore.param.userPID == '') {
      return;
    }
    const reqData = {
      PID: joinStore.param.userPID,
    } as GetParticipantRequest;
    const body = {
      Secret: '',
      Type: 'GetParticipant',
      Data: reqData,
    };

    joinStore.submitting = true;
    const t = useLocalStore().get;
    api
      .post('/api', body)
      .then(function (response: any) {
        joinStore.submitting = false;
        const data = response.data  as GetParticipantResponse;

        switch (data.Status) {
          case 'ok':
            if(!data.Participant) return;
            if (data.Participant?.Block) {
              joinStore.meet.Title = data.Participant.MeetTitle;
              joinStore.showJoinBtn = false;
              joinStore.message = 'blockUserMsg';
              return;
            }
            if (joinStore.param.directJoin) signal.connect(joinStore.param.userPID, data.Participant?.MeetInfoID);
            else joinStore.showJoinBtn = true;
            joinStore.meet.Title = data.Participant.MeetTitle;
            joinStore.meet.ID = data.Participant.MeetInfoID;
            joinStore.userName = data.Participant.UserName;//gggg
            // let meet : meetInfo = Object.assign(new meetInfo(), data)
            // console.log(meet)
            // joinStore.meet=meet
            // if (joinStore.param.directJoin ) {
            //
            //   joinRoom.join()
            // }
            // joinStore.showJoinBtn=true
            return;
          case 'no':
            joinStore.message = 'user_not_found';
            joinStore.showJoinBtn = false;
            return;
          case 'MeetIsDelete':
            joinStore.message = 'MeetIsDelete';
            joinStore.showJoinBtn = false;
            return;
          case 'UserCountLimit':
            joinStore.message = 'UserCountLimit';
            joinStore.showJoinBtn = false;
            return;
          default:
            return;
        }
      })
      .catch(function (error: any) {
        joinStore.submitting = false;
        console.log(error);
      });
  },

  playSilenceAudio(){
    const a = document.getElementById('silenceAudioElement')
    if(a){
      const el = a as HTMLMediaElement
      el.play()
    }
  },

  setLatestJoinInfo(userPid : string){
    const store=useJoinStore()

    const meetId=store.meet.ID

    const p= {} as JoinByLatestInfoRequest
    p.JoinRole=store.param.role
    p.PID=userPid
    p.UserName=store.param.userName
    p.Pass=store.param.password
    console.log(p)

    // const j =  toJson(JoinByLatestInfoRequestSchema , {
    //   PID:userPid,
    //   JoinRole:store.param.role,
    //   Pass:store.param.password,
    //   UserName:store.param.userName
    // })
    //console.log(j);

    localStorage.setItem('LatestJoinInfo_'+meetId , JSON.stringify(p));

  },
  loadLatestJoinInfo():boolean{
    const joinStore = useJoinStore();
    const obj=localStorage.getItem('LatestJoinInfo_'+joinStore.param.meetID)
    if(!obj) return false
   try {

      const m=fromJson(JoinByLatestInfoRequestSchema , JSON.parse(obj))//  new JoinByLatestInfoRequest().fromJsonString(obj)
      if(!m) return false
      if(m.UserName=='') return false
      joinStore.latestJoinInfo=m
      return true
    }catch  {
      this.removeLatestJoinInfo()
      return false
    }


  },
  removeLatestJoinInfo(){
    const joinStore = useJoinStore();
    localStorage.removeItem('LatestJoinInfo_'+joinStore.param.meetID)
  },
  joinByLatestInfo(){

    const joinStore = useJoinStore();
    const m=joinStore.latestJoinInfo as JoinByLatestInfoRequest
    if(m.UserName=='' || m.PID==''){
      localStorage.removeItem('LatestJoinInfo_'+joinStore.param.meetID)
      this.GetMeetInfo()
    }


    const body = {
      Secret: '',
      Type: 'JoinByLatestInfo',
      Data: m,
    };

    joinStore.submitting = true;
    const t = useLocalStore().get;
    api
        .post('/api', body)
        .then(function (response: any) {
          joinStore.submitting = false;
          const data = response.data as JoinByLatestInfoResponse;

          switch (data.Status) {
            case 'ok':
              // if (data.Participant.Block) {
              //   joinStore.meet.Title = data.Participant.MeetTitle;
              //   joinStore.showJoinBtn = false;
              //   joinStore.message = t('blockUserMsg');
              //   return;
              // }
              joinStore.disableJoinBtn=false
              joinStore.latestJoinInfoEnable=true
             // joinStore.showFormInput=false
              joinStore.showJoinBtn = true;
              joinStore.meet.Title=data.MeetName
              // signal.connect(joinStore.param.userPID, data.Participant.MeetInfoID);

              return;
            case 'no':
              joinRoom.removeLatestJoinInfo()
              joinRoom.GetMeetInfo()
              return;

            case 'UserCountLimit':
              joinStore.message = 'UserCountLimit';
              joinStore.showJoinBtn = false;
              return;
            case 'blocked':
              joinStore.message = 'blockUserMsg';
              joinStore.showJoinBtn = false;
              return;
            default:
              joinRoom.removeLatestJoinInfo()
              joinRoom.GetMeetInfo()
              return;
          }
        })
        .catch(function (error: any) {
          joinStore.submitting = false;
          console.log(error);
        });
  }

};
//export default {joinRoom,meetInfo}
