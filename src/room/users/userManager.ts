import type { Participant, Permission } from 'src/model/model_pb';
import type {  NewParticipant, RemoveUserResponse } from 'src/model/messaging_pb';
import { useUsersStore } from 'src/room/users/usersStore';
import { useRtcStore } from 'src/room/webrtc/rtcStore';
import { useSettingsStore } from 'src/room/settings/settingsStore';
//import { useLayoutStore } from 'src/room/layoutStore';
import panelManager from 'src/room/panelManager/panelManager.ts';
import { useLocalStore } from 'src/stores/localStore';
import { useUserManagerStore } from 'src/room/users/userManagerStore.ts';
import recordService from "src/room/record/record.ts";

const userManager: {
  DefaultPermission: Permission;
  setUserList(s: { [key: string]: Participant }): any;
  userClick(userId: string): any;
  removeUser(m: RemoveUserResponse): any;
  newUser(m: NewParticipant | undefined): any;
  showUserCount(): any;
} = {
  DefaultPermission: {} as Permission,
  setUserList(s: { [key: string]: Participant }): any {
    const us = useUsersStore();

    console.log(s);
    const map = new Map(Object.entries(s));
    us.users = map;
    this.showUserCount();

    map.forEach(a=>{
      if(a.IsRecorder){
        recordService.onRecorderUserJoin(a , false)
      }
    })
  },

  userClick(userId: string) {
    const t = useLocalStore().get;
    const us = useUsersStore();
    const managerStore = useUserManagerStore();
    if (!us.me.role) return;
    const user = us.users.get(userId);
    if (!user) return;

    useSettingsStore().drawer = false;
    useSettingsStore().title = t('userPermissionTitle') + user.name;
    useSettingsStore().activeTab = 'userManager';
    useSettingsStore().rDrawer = true;
    managerStore.blockUserToggleBtn = false;
    managerStore.tab.value = 'permissions';
    console.log(user);
    const permissionModel = managerStore.permissionModel;

    permissionModel.userID = user.id;
    // permissionModel.title = t('userPermissionTitle') + p.name
    permissionModel.type = 'user';
    const clone = Object.assign({}, user.permission);
    if (!clone) return;

    permissionModel.per = clone;
  },

  removeUser(m: RemoveUserResponse): any {
    const us = useUsersStore();

    recordService.onUserLeft(m.id)

    us.users.delete(m.id);
    if (useRtcStore().users.has(m.id)) useRtcStore().users.delete(m.id);
    useRtcStore().users.delete(m.id+'mediaFile');
    if (useRtcStore().screenSenderId == m.id) {
      panelManager.ReternFromScreenShare();
    }
    this.showUserCount();
  },

  newUser(m: NewParticipant | undefined): any {
    const us = useUsersStore();

    if (!m) return;
    if (!m.participant) return;

    us.users.set(m.participant?.id, m.participant);
    this.showUserCount();

    if(m.participant.IsRecorder){
     recordService.onRecorderUserJoin(m.participant , true)
    }


  },

  showUserCount() {
    // const us = useUsersStore();
    //
    // const layoutStore = useLayoutStore();
    // let unShowNewUser = false;
    // if (layoutStore.selected.id < 4 && !layoutStore.usersShow) {
    //   unShowNewUser = true;
    // }
    // if (layoutStore.selected.id > 3 && !useSettingsStore().drawer) {
    //   unShowNewUser = true;
    // }
    // if (layoutStore.selected.id > 3 && useSettingsStore().drawer && !layoutStore.sidebarUsersShow) {
    //   unShowNewUser = true;
    // }
    // if (unShowNewUser) us.unShowNewUser = us.users.size;
  },
};

export default userManager;
