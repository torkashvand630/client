import { defineStore } from 'pinia';
//import {FileModel} from "src/room/model/model_pb";

export const useFileStore = defineStore('file', {
  state: () => {
    return {
      tab: { value: 'list', label: 'list' },
      showModal: false,
      files: [{}],
    };
  },
  actions: {
    increment() {},
    getFileById(id: string) {
      const x = () => {
        
      }
    }
  },
});
