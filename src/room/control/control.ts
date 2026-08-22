import { useControlStore } from 'src/room/control/controlStore';
import { type EndMeet, type MeetControl, MeetControlType, type MessageRequest } from 'src/model/messaging_pb';
//import hub from 'src/room/plugins/hub';
import { useJoinStore } from 'src/room/join/joinStore';
import signal from 'src/room/plugins/signal';
import { useLocalStore } from 'src/stores/localStore';
// import {useMeetStore} from "stores/meetStore";
//import {useSettingsStore} from "src/room/settings/settingsStore";
import blockMeet from 'src/room/plugins/blockMeet';
import { rtcRoom } from 'src/room/webrtc/rtcRoom.ts';
import {useUsersStore} from "src/room/users/usersStore.ts";
import signalHelper from "src/room/plugins/signalHelper.ts";

const control = {
  parse: function (m: MeetControl) {
    if (m == null) return;
    //  if(!m.meetControl) return;
    switch (m.meetControl) {
      case MeetControlType.End:
        control.end();
        break;
      case MeetControlType.Reload:
        // this.end()
        break;
      case MeetControlType.Exit:
        control.exit();
        break;
      case MeetControlType.Disconnect:
        this.end();
        break;
      case MeetControlType.UserCountLimitErr:
        this.UserCountLimitErr();
        break;
      case MeetControlType.UserNotFound:
        this.UserNotFound();
        break;
      case MeetControlType.ExistUser:
        this.ExistUser();
        break;
      case MeetControlType.BlockUserMsg:
        this.blockUser();
        break;
      default:
        return;
    }
  },

  logoutBtnClick() {
    console.log('logout');
    control.exit();
  },
  end() {
    control.exit();
  },
  blockUser() {
    const t = useLocalStore().get;
    console.error('block user');
    blockMeet.set();
    // signalMessage.aloow=false
    signal.forceDisconnect();
    useJoinStore().message = 'blockUserMsg';
    useJoinStore().showJoinPanel = true;
    useJoinStore().showJoinBtn = false;
  },
  UserCountLimitErr() {
    const t = useLocalStore().get;
    console.error('UserCountLimitErr');
    // signalMessage.aloow=false
    signal.forceDisconnect();
    useJoinStore().message = 'UserCountLimit';
    useJoinStore().showJoinPanel = true;
    useJoinStore().showJoinBtn = false;
  },
  UserNotFound() {
    const t = useLocalStore().get;
    console.error('UserNotFound');
    // signalMessage.aloow=false
    signal.forceDisconnect();
    useJoinStore().message = 'user_not_found';
    useJoinStore().showJoinPanel = true;
    useJoinStore().showJoinBtn = false;
  },

  ExistUser() {
    const t = useLocalStore().get;
    console.error('ExistUser');
    // signalMessage.aloow=false
    signal.forceDisconnect();
    rtcRoom.disconnectRoom();
    useJoinStore().message = 'user_exist';
    useJoinStore().showJoinPanel = true;
    useJoinStore().showJoinBtn = false;
  },

  endMeetBtnClick() {
    const controlStore = useControlStore();
    console.log('endMeet');
    controlStore.endMeetConfirm = true;
  },

  endMeetConfirmBtnClick() {
    console.log('endMeetConfirm');
    const us=useUsersStore()
    if(!us.me.role) return;
    // const resp = {
    //   message: {
    //     case: 'endMeet',
    //     value: {} as EndMeet,
    //   },
    // } as MessageRequest;
    signalHelper.sendMessage("endMeet" , {} as EndMeet)
    //hub.send(resp);
  },

  exit(): any {
    console.log('exit');

    signal.forceDisconnect();
    rtcRoom.disconnectRoom();

    window.location.href = '/';
  },
};
export default control;
