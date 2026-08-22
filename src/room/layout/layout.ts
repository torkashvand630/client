import {useLayoutStore} from 'src/room/layout/layoutStore.ts';
//import {useQuasar} from 'quasar'

//const $q = useQuasar()
//import {Screen} from 'quasar'
import {useSettingsStore} from 'src/room/settings/settingsStore.ts';

//import {watch} from 'vue'

import LayoutItem from 'src/room/layout/layoutItem.ts';


//import panelManager from "src/room/panelManager/panelManager";
import {usePanelStore} from 'src/room/panelManager/panelStore.ts';
import {PanelType} from 'src/model/messaging_pb.ts';
//import handler from "src/room/webrtc/handler";
import {useRtcStore} from 'src/room/webrtc/rtcStore.ts';
//import manager from './professionalWhiteboard/manager.ts';
import {useUsersStore} from "src/room/users/usersStore.ts";
import layoutItem from "src/room/layout/layoutItem.ts";
//import manager from "src/room/whiteboard/manager.ts";

const layout = {
    list: new Map() as Map<number, LayoutItem>,
    matchList: new Map() as Map<number, LayoutItem>,
    load() {
        this.list.set(1, new LayoutItem(1, false, 1));
        this.list.set(2, new LayoutItem(2, true, 2));
        this.list.set(3, new LayoutItem(3, true, 3));
        this.list.set(4, new LayoutItem(4, false, 2));
        this.list.set(5, new LayoutItem(5, false, 3));
        //layoutStore.layout=this.list
    },
    bestLayout(): LayoutItem {
        let id = this.bestLayoutID();
        if (usePanelStore().activePanel == PanelType.Conference) {
            if (id == 1 || id == 3) id = 2;
            if (id == 5) id = 4;
        }
        const s = this.list.get(id);
        if (!s) return new LayoutItem(1, true, 1);
        return s;
    },

    bestLayoutID(): number {
        const layoutStore = useLayoutStore();
        let selected = 1; // new LayoutItem(1 , true , 1 )
        const w = window.innerWidth;
        const h = window.innerHeight;
        let list = [1, 2, 3, 4, 5];
        //  console.warn('w : ', w, ' h : ', h)
        if (w > 1400) {
            selected = 1;
            if (h < 850) selected = 2;
        } else {
            if (w > 1200) {
                if (h < 850) selected = 3;
            } else {
                if (w > 1000) {
                    selected = 1;
                    if (h < 850) {
                        list = [2, 3, 4, 5];
                        selected = 2;
                    }
                } else {
                    list = [4, 5];
                    selected = 4;
                }
            }
        }

        if (w < 600) {
            list = [4];
            selected = 4;

        }


        if (h < 600 && w > 500) {
            list = [5];
            selected = 5;
        }
        if (useUsersStore().me.IsRecorder) selected = 1
        layoutStore.layout = new Map() as Map<number, LayoutItem>;
        list.forEach(value => {
            const t = this.list.get(value);
            if (t) layoutStore.layout.set(value, t);
        });
        return selected;
    },

    setLayoutByID(id: number) {

        if (usePanelStore().activePanel == PanelType.Conference) {
            if (id == 1 || id == 2) id = 3;
            if (id == 5) id = 4;
        }

        const s = this.list.get(id);
        if (!s) return; //new LayoutItem(1, true, 1)
        this.selLayout(s);

    },

    selLayout(a: layoutItem) {
        const layoutStore = useLayoutStore();
        layoutStore.selected = a;
        layoutStore.id = a.id
        let chatShow = false;
        let usersShow = false;
        if (a.id < 4) {
            chatShow = true;
            usersShow = true;
        } else {
        }


        layoutStore.chatShow = chatShow;
        layoutStore.usersShow = usersShow;
        this.applyEffect()

        //manager.setPanel();
    },
    applyEffect() {
        const ls = useLayoutStore();
        let id = ls.id;

        if (id === 1) {
            ls.pane_1_1 = true;
            ls.pane_2 = false;
            ls.pane_3_1 = false;
        }
        if (id === 2) {
            ls.pane_2 = true;
            ls.pane_1_1 = false;
            ls.pane_3_1 = false;
        }
        if (id === 3) {
            ls.pane_3_1 = true;
            ls.pane_1_1 = false;
            ls.pane_2 = false;
        }

        if (id === 4) {
            ls.pane_3_1 = true;
            ls.pane_1_1 = false;
            ls.pane_2 = false;
        }
        if (id === 5) {
            ls.pane_2 = true;
            ls.pane_1_1 = false;
            ls.pane_3_1 = false;
        }
        this.setPaneSize()
    },

    applyEffect_old() {
        const ls = useLayoutStore();
        let id = ls.id;

        if (id === 1) {
            ls.pane_1_1 = true;
            setTimeout(() => {
                ls.paneSize.p_3 = ls.paneSize.p_3 === 75 ? 76 : 75;
                ls.paneSize.p_2 = 0;
                ls.paneSize.p_1 = ls.paneSize.p_1 === 25 ? 26 : 25;
            }, 0)
        }
        if (id === 2) {
            ls.pane_2 = true;
            setTimeout(() => {
                ls.paneSize.p_3 = ls.paneSize.p_3 === 60 ? 61 : 60;
                ls.paneSize.p_2 = ls.paneSize.p_2 === 20 ? 21 : 20;
                ls.paneSize.p_1 = ls.paneSize.p_1 === 20 ? 21 : 20;
            }, 0)
        }
        if (id === 3) {
            ls.pane_3_1 = true;
            setTimeout(() => {
                ls.paneSize.p_3 = ls.paneSize.p_3 === 75 ? 76 : 75;
                ls.paneSize.p_2 = 0;
                ls.paneSize.p_1 = ls.paneSize.p_1 === 25 ? 26 : 25;
            }, 0)
        }

        if (id === 4) {
            ls.pane_3_1 = true
            setTimeout(() => {
                ls.paneSize.p_3 = ls.paneSize.p_3 === 100 ? 99.99 : 100;
                ls.paneSize.p_2 = 0;
                ls.paneSize.p_1 = 0;
            }, 0)
        }
        if (id === 5) {
            ls.pane_2 = true
            setTimeout(() => {
                ls.paneSize.p_3 = ls.paneSize.p_3 === 75 ? 76 : 75;
                ls.paneSize.p_2 = ls.paneSize.p_2 === 25 ? 26 : 25;
                ls.paneSize.p_1 = 0;
            }, 0)
        }
    },

    setPaneSize() {
        const ls = useLayoutStore();

        let id = ls.id;
        setTimeout(() => {
            switch (id) {
                case 1:
                    ls.paneSize.p_3 =   78;
                    ls.paneSize.p_2 = 0;
                    ls.paneSize.p_1 =   22;
                    break;
                case 2:
                    if ( !ls.pane_1_1 && !ls.chatShow && !ls.usersShow) {
                        ls.paneSize.p_3 =  80;
                        ls.paneSize.p_2 =  20;
                        ls.paneSize.p_1 = 0;
                    }else {
                        ls.paneSize.p_3 =70;// ls.paneSize.p_3==70 ? 71 : 70;
                        ls.paneSize.p_2 =15;// ls.paneSize.p_2==15 ? 16 : 15;
                        ls.paneSize.p_1 =15;// ls.paneSize.p_1==15 ? 16 : 15;
                        // ls.paneSize.p_3_1=0;
                        // ls.paneSize.p_3_2=100;

                    }
                    break;
                case 3:
                    if ( !ls.pane_1_1 && !ls.chatShow && !ls.usersShow) {
                        ls.paneSize.p_3 =  100;
                        ls.paneSize.p_2 = 0;
                        ls.paneSize.p_1 = 0;
                    }else {
                        ls.paneSize.p_3 =   80;
                        ls.paneSize.p_2 = 0;
                        ls.paneSize.p_1 =  20;
                    }

                    break;
                case 4:
                    ls.paneSize.p_3 =  100;
                    ls.paneSize.p_2 = 0;
                    ls.paneSize.p_1 = 0;
                    // ls.paneSize.p_3_1=25;
                    // ls.paneSize.p_3_2=75;
                    break;
                case 5:
                    ls.paneSize.p_3 =  75;
                    ls.paneSize.p_2 =  25;
                    ls.paneSize.p_1 = 0;


            }

        }, )
    },

    setPaneSize_old() {
        const ls = useLayoutStore();
        let id = ls.id;
        setTimeout(() => {
            switch (id) {
                case 1:
                    ls.paneSize.p_3 = ls.paneSize.p_3 === 78 ? 77 : 78;
                    ls.paneSize.p_2 = 0;
                    ls.paneSize.p_1 = ls.paneSize.p_1 === 22 ? 23 : 22;
                    break;
                case 2:
                    let p1 =20;let p2=20 ; let p3=60;
                    if ( !ls.pane_1_1 && !ls.chatShow && !ls.usersShow) {

                        ls.paneSize.p_3 = ls.paneSize.p_3 === 80 ? 81 : 80;
                        ls.paneSize.p_2 = ls.paneSize.p_2 === 20 ? 21 : 20;
                        ls.paneSize.p_1 = 0;
                    }else {
                        ls.paneSize.p_3 = ls.paneSize.p_3 === 70 ? 71 : 70;
                        ls.paneSize.p_2 = ls.paneSize.p_2 === 15 ? 16 : 15;
                        ls.paneSize.p_1 = ls.paneSize.p_1 === 15 ? 16 : 15;
                    }



                    break;
                case 3:
                    if ( !ls.pane_1_1 && !ls.chatShow && !ls.usersShow) {

                        ls.paneSize.p_3 = ls.paneSize.p_3 === 100 ? 99 : 100;
                        ls.paneSize.p_2 = 0;
                        ls.paneSize.p_1 = 0;
                    }else {
                        ls.paneSize.p_3 = ls.paneSize.p_3 === 80 ? 79 : 80;
                        ls.paneSize.p_2 = 0;
                        ls.paneSize.p_1 = ls.paneSize.p_1 === 20 ? 21 : 20;
                    }

                    break;
                case 4:
                    ls.paneSize.p_3 = ls.paneSize.p_3 === 100 ? 101 : 100;
                    ls.paneSize.p_2 = 0;
                    ls.paneSize.p_1 = 0;
                    break;
                case 5:
                    ls.paneSize.p_3 = ls.paneSize.p_3 === 75 ? 76 : 75;
                    ls.paneSize.p_2 = ls.paneSize.p_2 === 25 ? 26 : 25;
                    ls.paneSize.p_1 = 0;


            }

        }, 0)
    },

    resizeEvent() {
        this.load();
        const bestID = this.bestLayoutID();
        this.setLayoutByID(bestID);


    },

    setAllChange() {
        layout.resizeEvent();
    },
};
export default layout;
