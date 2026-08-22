import { defineStore } from 'pinia';

import Local from 'src/plugins/local';


export const useLocalStore = defineStore('Local', {
  state: () => {
    return {
      isInit: false,
      isRtl: false,
      t: {} as any,
      back: {} as any,
      current: {
        id: 0,
        name: 'en',
        isRtl: false,
        icon: '',
        title: 'English',
      },
      list: [] as any,
    };
  },
  actions: {
    init() {
      // @ts-ignore
      if(!window.translate) return
      this.list = Local.getLocalList();
      this.t = Local.getTranslate(null);
      this.back = Local.getTranslate(null);
      this.isInit=true;
    },
    setLocal(lang: string) {
      this.t = Local.getTranslate(lang);

      // for (const loc of this.list) {
      //   if(loc.name == lang) this.current=loc
      // }
    },
    set(m: any) {
      this.t = m;
    },
    get(s: string | undefined) {
      if(!s) return ''
      let g = this.t[s];
      if(g) return g;
      g=this.back[s]
      if(g) return g;
      return '';
    },
  },
});
