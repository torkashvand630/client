

import appData from '@/plugins/appData.ts';

import layout from '@/room/layout/layout.ts';
import {useSettingsStore} from "@/room/settings/settingsStore.ts";
//import manager from "src/room/whiteboard/manager.ts";


const fullscreen = {

  toggle(e: any) {
    console.log('fullScreen request')
    let target;
    if (e == 'body') {
      target = document.documentElement;
      // target=document.rootElement as HTMLElement
    } else target = document.getElementById(e) as HTMLElement;

    const doc = window.document;
    const docEl =target;// doc.documentElement;
    // @ts-ignore
    const requestFullScreen = docEl.requestFullscreen || docEl.mozRequestFullScreen || docEl.webkitRequestFullScreen || docEl.msRequestFullscreen;
    // @ts-ignore
    const cancelFullScreen = doc.exitFullscreen || doc.mozCancelFullScreen || doc.webkitExitFullscreen || doc.msExitFullscreen;

    // @ts-ignore
    if(!doc.fullscreenElement && !doc.mozFullScreenElement && !doc.webkitFullscreenElement && !doc.msFullscreenElement) {
      requestFullScreen.call(target);
      useSettingsStore().fullScreen=true;
    }
    else {
      cancelFullScreen.call(doc);
      useSettingsStore().fullScreen=false;
    }

    console.log(appData)

    if (appData.isMobile) {
      console.log('is mobile');
      //  this.resizeEvent()
      setTimeout(() => {
        layout.resizeEvent();
        //manager.setViewport(0);
      }, 1000);
    }
  },

};
export default fullscreen;
