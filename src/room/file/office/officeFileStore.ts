import { defineStore } from 'pinia';
import type { FileModel } from '@/model/model_pb.ts';
import type { OfficeFileDto , OfficeFile } from '@/model/model_pb.ts';
import { useSettingsStore } from '@/room/settings/settingsStore.ts';
import { useUsersStore } from '@/room/users/usersStore.ts';

//import { Screen, useQuasar , Platform } from 'quasar';
import appData from '@/plugins/appData.ts';

export const useOfficeFileStore = defineStore('officefile', {
  state: () => {
    return {
      tab: { value: 'list', label: 'list' },
      showModal: false,
      officeFileDto: {} as OfficeFileDto,
      files: [{}] as OfficeFile[],
    };
  },
  getters: {
    getUrl: state => {
      const baseUrl = state.officeFileDto.officeUrl;
      const meetID = useSettingsStore().meetID;
      let fileServerUrl=useSettingsStore().clientConfig.ExternalFileServerUrl
      const fileName = state.officeFileDto.activeFileName;
      const userName = useUsersStore().me.name;
      const userId = useUsersStore().me.id;
      // let url = baseUrl + meetID + '_' + fileName + '&access_token=' + userName;
       let url= baseUrl+appData.host + state.officeFileDto.activeFilePath+ '&access_token=' + userName;
       if(state.officeFileDto.activeOfficeType=='only'){
         let mode = useUsersStore().perm.office ?  'edit' : 'view';
        // const $q = useQuasar()
         let type = appData.isMobile ? 'mobile' : 'desktop';
         url= appData.host + state.officeFileDto.activeFilePath + '&userid=' + userId + '&userName='+userName + '&mode=' + mode + '&type=' + type   ;
       }
       else {
         //if (!useUsersStore().me.permission?.office || Screen.xs) url = url + '&permission=readonly';
       }

      console.log(url);
      //let readOnly = false


      return url;
    },
  },
  actions: {
    increment() {},
  },
});
