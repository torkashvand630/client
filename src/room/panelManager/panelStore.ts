import {defineStore} from 'pinia';
import {PanelType} from 'src/model/messaging_pb';

export const usePanelStore = defineStore('panel', {
    state: () => {
        return {
            activePanel: PanelType.WB,
            prevPanel: PanelType.WB,
        };
    },
    getters: {
        getActive: state => {
            return state.activePanel;
        }
    },

});
