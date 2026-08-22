import { defineStore } from 'pinia';

import type { Permission } from 'src/model/model_pb';

export const useUserManagerStore = defineStore('userManager', {
  state: () => {
    return {
      permissionModel: {
        userID: '',
        title: '',
        type: '',
        per: {} as Permission,
        currentUserRole:0,
      },
      openPermissionModal: false,
      blockUserToggleBtn: false,
      tab: { value: 'permissions' , label:'' },
      showPermission: false,
    };
  },
  actions: {},
});
