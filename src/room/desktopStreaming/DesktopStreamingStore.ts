import { defineStore } from 'pinia';

import type { DesktopStreamingDto } from 'src/model/model_pb';

export const useDesktopStreamingStore = defineStore('DesktopStreaming', {
  state: () => {
    return {
      model: {} as DesktopStreamingDto,
      tmpSelectedImage:'firefox',
      forceReloadNum:1,
    };
  },
  getters: {},

  actions: {
    increment() {

    },
  },
});
