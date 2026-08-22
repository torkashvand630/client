import type { OfficeFileDto, OfficeFile } from '@/model/model_pb.ts';
import { useOfficeFileStore } from '@/room/file/office/officeFileStore.ts';
import type {EndMeet, MessageRequest, OfficeFileSelectRequest, OfficeFileSelectResponse} from '@/model/messaging_pb.ts';
//import hub from 'src/room/plugins/hub';
//import { useLocalStore } from 'src/stores/localStore';
import { useUsersStore } from '@/room/users/usersStore.ts';
import { useSettingsStore } from '@/room/settings/settingsStore.ts';
import panelManager from '@/room/panelManager/panelManager.ts';
import signalHelper from "@/room/plugins/signalHelper.ts";

const officeFileService = {
  list: {},
  setBaseDto(m: OfficeFileDto): any {
    const fileStore = useOfficeFileStore();

    const list = m.officeFileList;
    if (list) {
      this.setFileList(list);
    }
    fileStore.officeFileDto = m;
  },

  setFileList(m: { [p: number]: OfficeFile }): any {
    const fileStore = useOfficeFileStore();

    this.list = m;

    const tmp = [];
    for (const k in m) {
      const f = m[k];
      if (!f) continue;

      tmp.push(f);
      // fileStore.files.push(f)
    }
    fileStore.files = tmp;
  },

  sendSelectFile(fileID: string, fileName: string , officeType : string): any {
    if (!useUsersStore().me.permission?.office) return;
    //useWbStore().tmpDisable=true

    console.log(fileID);
    // const resp = {
    //   message: {
    //     case: 'officeFileSelect',
    //     value: {
    //       id: fileID,
    //       name: fileName,
    //       officeType: officeType,
    //     } as OfficeFileSelectRequest,
    //   },
    // } as MessageRequest;
    // hub.send(resp);

    const cm =  {
          id: fileID,
          name: fileName,
          officeType: officeType,
        } as OfficeFileSelectRequest
    signalHelper.sendMessage("officeFileSelect" , cm)
    useSettingsStore().rDrawer = false;
  },

  getSelectFile(m: OfficeFileSelectResponse) {
    const fileStore = useOfficeFileStore();
    if (!m) return;
    fileStore.officeFileDto.activeFileId = m.id;
    fileStore.officeFileDto.activeFileName = m.name;
    fileStore.officeFileDto.activeFilePath= m.path;
    fileStore.officeFileDto.activeOfficeType = m.officeType;
    panelManager.activeOfficeFromServer();
    console.log(m.id);

    fileStore.files.forEach((file) => {
      if(file.pid === m.pid) {
        file.ext=m.ext;
        file.id=m.id ;
      }
    })
  },
};

export default officeFileService;
