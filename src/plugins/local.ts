// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import { useLocalStore } from 'src/stores/localStore';
//import translate from './translate'
const Local: {
  default: any;
  get(item: string): string;
  getLocalList(): any;
  setLang(): any;
  getTranslate(lang: any): any;
} = {
  default: null,
  get(item: string): string {
    // this.t=useLocalStore().t
    //return this.default[item]
  },
  getLocalList(): any {
    if(!window.translate) return []
    const infos = translate.info;
    const list: any[] = [];
    for (const [key, value] of Object.entries(infos)) {
      list.push(value);
    }

    return list;
  },

  getTranslate(lang: any): any {
    if(!window.translate) return null
    if (!lang || lang === '') return translate.en;
    const res = translate[lang];
    if (res) return res;

    return translate.en;
  },
  setLang(): any {
    this.default = translate.fa;

    // localStore.list=list
  },
};

export default Local;
