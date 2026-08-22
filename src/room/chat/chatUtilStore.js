import { defineStore } from 'pinia';

export const useChatUtilStore = defineStore('ChatUtil', {
  state: () => {
    return {
      scrollAreaRef: {},
    };
  },
  // could also be defined as
  // state: () => ({ count: 0 })
  actions: {
    getNewChat() {
      console.log('get new chat');
      this.scrollAreaRef.setScrollPosition('vertical', 0);
    },
    setScrollAreaRef(a) {
      this.scrollAreaRef = a;
    },
  },
});
