import { defineStore } from 'pinia'
import LayoutItem from "src/room/layout/layoutItem.ts";
import layout from "src/room/layout/layout.ts";
import {usePanelStore} from "src/room/panelManager/panelStore.ts";
import {PanelType} from "src/model/messaging_pb.ts";

export const useLayoutStore = defineStore('layout', {
    state: () => ({
        id: 1,
        pane_1_1: false,
        pane_2: false,
        pane_3_1: false,
        paneSize:{
            p_1: 20,
            p_2: 20,
            p_3: 60,
            p_1_1: 0,
            p_1_2: 50,
            p_1_3: 50,
            p_3_1: 25,
            p_3_2: 75,
        },
        chatShow: false as boolean,
        chatForceMobileShow: false,
        usersShow: false as boolean,
        sidebarChatShow: false as boolean,
        sidebarUsersShow: false as boolean,
        drawer: false,
        sideBarShow: 1 as number,
        reverseLayout:false,
        layout: new Map() as Map<number, LayoutItem>,
        selected: new LayoutItem(1, true, 1) as LayoutItem,
        EditMode:'page' as string,
        screen:{w: 200 , h : 200},
        topBarInBottom: false,

    }),
    getters: {
        userPanelIsVisible(state) {
            let b = true
             if (state.id > 3 ) b = false
             if (!state.usersShow) b = false
            return b
        },
        chatPanelIsVisible(state) {
            let b = false
            if (state.id > 3 ) {
                if(usePanelStore().activePanel==PanelType.Conference && state.chatForceMobileShow) b=true
                if(state.sidebarChatShow && state.sideBarShow && state.drawer) b = true
            }else {
                if(state.chatShow) b = true
            }


            //if ( state.id < 3 && !state.chatShow) b = false
            return b
        },
        getPane_1(state) {
            let m= true
            if (state.id>3) m= false
            else {
                if ( !state.pane_1_1 && !state.chatShow && !state.usersShow) {
                    // setTimeout(()=>{
                    //     state.paneSize.p_1=0
                    //     state.paneSize.p_2=20
                    //     state.paneSize.p_3=81
                    // })

                    m = false
                }else {
                    // state.paneSize.p_1=20
                    m = true
                }
            }


            layout.setPaneSize()

            return m

        }
    },
    actions: {
        increment() {
          //  this.count++
        },
    },
})
