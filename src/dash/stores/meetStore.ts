import { defineStore } from 'pinia';
//import {MeetIn} from "";

import type { MeetInfo } from 'src/model/model_pb.ts';

export const useMeetStore = defineStore('meet', {
  state: () => {
    return {
      current: {} as MeetInfo,
    };
  },
  actions: {
    set(m: MeetInfo) {
      this.current = m;
    },
  },
});
