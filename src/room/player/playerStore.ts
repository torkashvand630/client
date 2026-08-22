import { defineStore } from 'pinia';

import type { OfficeFileDto, VideoPlayerDto } from 'src/model/model_pb';

export const usePlayerStore = defineStore('player', {
  state: () => {
    return {
      tmpUrl: '' as string,
      tmpFollowing: false,
      model: {} as VideoPlayerDto,
      type: '',
      errMessage: '',
    };
  },
});
