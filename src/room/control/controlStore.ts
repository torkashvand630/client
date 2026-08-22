import { defineStore } from 'pinia';

export const useControlStore = defineStore('control', {
  state: () => {
    return {
      endMeetConfirm: false,
    };
  },
  actions: {},
});
