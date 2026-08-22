import { useLocalStore } from 'src/stores/localStore.ts';

//import translate from "src/plugins/translate.js";
// import faLang from "src/lang/fa.mjs"
// import enlang from "src/lang/en-US"
//import urlParser from "src/plugins/urlParser";

//const $q = useQuasar()
// export let t= {} as any
// export const tt=useLocalStore()
export const langSelect = {
  selectByID(id: any) {
    const localStore = useLocalStore();
    if (!localStore.isInit) {
      localStore.init()
    }

    const item = localStore.list[id];
    if (!item) return;

    localStorage.setItem('lang', item.name);
    localStore.current = item;
    localStore.setLocal(item.name);

    //const langStr = localStore.current.name;
    // @ts-ignore
   // Quasar.lang.set(translate[langStr]);

    console.log(item);
    if(item.isRtl){
      localStore.isRtl = true;
     // Quasar.lang.props.rtl = true;
      document.dir='rtl';
    }
    else {
     // Quasar.lang.props.rtl = false;
      localStore.isRtl = false;
      document.dir='ltr';
    }

  },
  selectByName(name: string) {
    const localStore = useLocalStore();
    if (!localStore.isInit) {
      localStore.init()
    }
    for (let i = 0; i < localStore.list.length; i++) {
      const t = localStore.list[i];
      if (t.name == name) {
        langSelect.selectByID(i);
      }
    }
  },
};

//export default langSelect
