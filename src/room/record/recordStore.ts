import { defineStore } from 'pinia';

import type { RecorderState } from 'src/model/recorder_pb.ts';

export const useRecordStore = defineStore('record', {
    state: () => {
        return {
            model: {} as RecorderState,
            tmpStreamUrl: "" as string,
            recordType: "" as string,
            recorderUserId: "" as string
        };
    },
    getters: {
        getIconColor: state => {
            if(state.model.IsActive) return 'primary'
            return ''
        }
    },

    actions: {
        increment() {
            this.model.Enable=true
        },
    },
});
