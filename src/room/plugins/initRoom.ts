import urlParser from 'src/plugins/urlParser.js';
import NoSleep from 'nosleep.js';
import appData from 'src/plugins/appData';
import layout from "src/room/layout/layout.ts";
import {useLayoutStore} from "src/room/layout/layoutStore.ts";
import {useJoinStore} from "src/room/join/joinStore.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
//import manager from "src/room/whiteboard/manager.ts";

const initRoom={
    init(){

        useJoinStore().param = urlParser.paramVal;
        this.setEventListener();
    },
    setEventListener(){
        const noSleep = new NoSleep();
        const ls=useLayoutMStore()
        document.addEventListener(
            'click',
            function enableNoSleep() {
                document.removeEventListener('click', enableNoSleep, false);
                noSleep.enable().then();
                //manager.setViewport(0).then(); wwwww
            },
            false
        );

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                // console.error("hidden")
            } else {
               // console.error("visibilityChange")
                //manager.visibilityChange();

            }
        });
        ls.width = window.innerWidth;
        ls.height = window.innerHeight;
        window.addEventListener(
            'resize',
            function (event) {
                ls.width = window.innerWidth;
                ls.height = window.innerHeight;

                if (!appData.isMobile)
                    setTimeout(() => {

                        layout.resizeEvent();
                        // useRtcStore().setVideoElementSize()
                        // whiteboard.resizeBoard(true)
                    }, 500);
                ls.resize()
            },
            false
        );

        screen.orientation.onchange = function (eve) {
            layout.resizeEvent();
            //whiteboard.resizeBoard(true)
            setTimeout(() => {
                layout.resizeEvent();
                // whiteboard.resizeBoard(true)
            }, 1000);
        };

    },

}
export default initRoom;
