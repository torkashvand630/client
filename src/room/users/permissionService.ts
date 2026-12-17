import type { BlockUser, MessageRequest, SetPermission , ChangeRoleRequest , ChangeRoleResponse } from 'src/model/messaging_pb';
import type { Participant, Permission } from 'src/model/model_pb';
//import hub from 'src/room/plugins/hub';
import { useUsersStore } from 'src/room/users/usersStore';
import userManager from 'src/room/users/userManager';
import { useRtcStore } from 'src/room/webrtc/rtcStore';
import { useUserManagerStore } from 'src/room/users/userManagerStore';
import { rtcRoom } from 'src/room/webrtc/rtcRoom.ts';
import panelManager from 'src/room/panelManager/panelManager.ts';
//import manager from "src/room/whiteboard/manager.ts";
import signalHelper from "src/room/plugins/signalHelper.ts";
import diagramFrame from "src/room/diagram/diagramFrame.ts";
//import {tr} from "@nuxt/ui/locale";
import {useNoteStore} from "@/room/note/noteStore.ts";
//import simpleWb from "@/room/simpleWb/simpleWb.ts";
import {wbService} from "@/room/wb/wbService.ts";

const PermissionService = {
  sendPermission() {
    const managerStore = useUserManagerStore();
    const s = {
      permission: managerStore.permissionModel.per,
      userId: managerStore.permissionModel.userID,
      type: managerStore.permissionModel.type,
    } as SetPermission;
    signalHelper.sendMessage("setPermission" , s)
    //if (this.activeUserForPermission=='DefaultPermission') s.type='default'
    // const resp = {
    //   message: {
    //     case: 'setPermission',
    //     value: s,
    //   },
    // } as MessageRequest;
    // hub.send(resp);
  },

  getPermission(m: SetPermission): any {
    const us = useUsersStore();
    console.log(m);
    if (!m) return;
    const perm = m.permission;
    if (!perm) return;
    const type = m.type;
    if (type == 'default') {
      userManager.DefaultPermission = perm;
      if (us.me.role == 0) PermissionService.setMyPermission(perm);
      for (const [key, u] of us.users) {
        if (u.role == 0) {
          this.setOtherUserPermission(perm, u as Participant);
        }
      }
      return;
    }

    const userID = m.userId;
    if (!userID) return;
    const user = us.users.get(userID);
    if (user) this.setOtherUserPermission(perm, user as Participant);

    if (us.me.id == userID) {
      PermissionService.setMyPermission(perm);
    }
  },

  setOtherUserPermission(perm: Permission, user: Participant) {
   // const us = useUsersStore();
    const rtcStore = useRtcStore();
    user.permission = perm;
    if (rtcStore.screenSenderId == user.id) {
      panelManager.ReternFromScreenShare();
    }
    const tmpUser = rtcStore.users.get(user.id);
    if (!tmpUser) return;
    if (!perm.audio) {
      tmpUser.audioTrack?.detach();
      tmpUser.audioTrack = null;
    }
    if (!perm.video) {
      tmpUser.videoTrack?.detach();
      tmpUser.videoTrack = null;
    }
    if (!(perm.audio || perm.video)) rtcStore.users.delete(user.id);
    if(!perm.player){
      let id=user.id+'mediaFile'
      if(rtcStore.pinUser?.id==id){
        rtcStore.pinUser=null
      }
        rtcStore.users.delete(id)
    }
  },

  setMyPermission(perm: Permission) {
    const us = useUsersStore();

    useNoteStore().changPerm(us.perm.notes , perm.notes)
    wbService.changePerm(us.perm.board , perm.board)
    us.me.permission = perm;
    us.perm = perm;
    if (!perm.audio) rtcRoom.disableAudio();
    if (!perm.video) rtcRoom.disableVideo();
    if (!perm.screen) rtcRoom.disableScreen();
    //if (perm.board != oldBoardVal) manager.setReadOnly();
    diagramFrame.sendPermToChild();
    //if (!perm.chat) useChatStore().targetEl = '';

  if(!us.me.IsRecorder)  this.showNotify(perm);
  },

  showNotify(perm: Permission) {
    console.log(perm)

    const managerStore = useUserManagerStore();
    managerStore.showPermission = true;
    setTimeout(() => {
      managerStore.showPermission = false;
    }, 118000);

  },

  sendBlockUser(id: string) {
    const s = {
      userId: id,
    } as BlockUser;
    signalHelper.sendMessage("blockUser" , s)
    // const resp = {
    //   message: {
    //     case: 'blockUser',
    //     value: s,
    //   },
    // } as MessageRequest;
    // hub.send(resp);
  },

  sendChangRole() {
    if (useUsersStore().me.role==0) return;

    const managerStore = useUserManagerStore();
    let newRole=0;
    if(managerStore.permissionModel.currentUserRole == 0 ) newRole=1;
    console.log('send chang role: new role '  , newRole)

    const req = {
      userId: managerStore.permissionModel.userID,
      newRole: newRole,
    } as ChangeRoleRequest
    console.log(req);
    signalHelper.sendMessage("changeRole" , req)
    //if (this.activeUserForPermission=='DefaultPermission') s.type='default'
    // const request = {
    //   message: {
    //     case: 'changeRole',
    //     value: req,
    //   },
    // } as MessageRequest;
    // hub.send(request);
  },
  getChangeRole(m: ChangeRoleResponse): any {
    const us = useUsersStore();
    console.log(m);
    if (!m) return;
    const id = m.userId;
    const user = us.users.get(id);
    if (!user) return;
    const newRole=m.newRole
    if(newRole==user.role){
      console.log("changeRole no chang role");
      return;
    }
    let newPerm = userManager.DefaultPermission;
    if(newRole==1){
      newPerm = {
        audio:true,
        video:true,
        screen:true,
        board:true,
        file:true,
        chat:true,
        office:true,
        player:true,
        diagram:true,
        notes:true,
        links:true,
        qaAnswer:true,
        qaQuestion:true,
      } as Permission
    }
    if(id==us.me.id){
      console.log("my changeRole ");
      this.setMyPermission(newPerm as Permission);
      us.me.role=newRole;
    }else {
      console.log("other user changeRole ");
      this.setOtherUserPermission(newPerm as Permission , user as Participant);
    }
    user.role=newRole;
  }
};

export default PermissionService;
