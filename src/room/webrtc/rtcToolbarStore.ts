import { defineStore } from 'pinia';

export const useRtcToolbarStore = defineStore('rtcToolbar', {
  state: () => {
    return {
      videoInputs: [] as MediaDeviceInfo[],
      audioInputs: [] as MediaDeviceInfo[],
      videoInputSelected: '',
      audioInputSelected: '',
    }
  }
  });