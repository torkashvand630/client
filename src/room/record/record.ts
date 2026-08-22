import type { RecorderState } from 'src/model/recorder_pb.ts';
import {useRecordStore} from "src/room/record/recordStore.ts";
import type {Participant} from "src/model/model_pb.ts";
import {useLocalStore} from "src/stores/localStore.ts";
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import {useUsersStore} from "src/room/users/usersStore.ts";

const recordService = {
    recorderUserId: "" as string,
    initModel(m : RecorderState | undefined) {
        console.log(m)
        if(!m) return
        let store=useRecordStore()
        store.model=m
    },
    onRecorderUserJoin(p : Participant , notify: boolean){
        const recStore=useRecordStore()
        this.recorderUserId=p.id
        recStore.recordType=p.RecordType
        recStore.model.IsActive=true
        if(!notify) return
        if(useUsersStore().me.IsRecorder) return;
        const t = useLocalStore().get;
        useBasicToast().message.type='success';
        useBasicToast().message.value=t('RecordingStarted')

    },
    onUserLeft(userId : string){
        if(userId!= this.recorderUserId) return
        const recStore=useRecordStore()
        recStore.recorderUserId=""
        recStore.recordType=""
        recStore.model.IsActive=false
        const t = useLocalStore().get;
        useBasicToast().message.type='success';
        useBasicToast().message.value=t('RecordingStopped')

    }
}
export default recordService;
