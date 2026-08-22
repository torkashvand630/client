import {defineStore} from "pinia";
import type { DiagramModel} from "src/model/model_pb.ts";
import {useSettingsStore} from "src/room/settings/settingsStore.ts";
import {useUsersStore} from "src/room/users/usersStore.ts";
import appData from "src/plugins/appData.ts";

export const useDiagramStore = defineStore('Diagram', {
    state: () => {
        return {
            model: {} as DiagramModel,
        };
    },
    getters: {
        getUrl: state => {
            let host = state.model.host;
            if(host=="/hostdiagram/") host = appData.host+ host;
            const meetID = useSettingsStore().meetID;
            const userName = useUsersStore().me.name;
            const userId = useUsersStore().me.id;
            let url = host// + "/?room=meet_" +meetID + "&user=" + userName+"&ui=sketch";
            return url;
        }
    },

    actions: {
        increment() {

        },
    },
});
