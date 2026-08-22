import { defineStore } from 'pinia';



export const useDashStore = defineStore('dash', {
    state: () => {
        return {
            Drawer: false,
            toggleSideBar: true,
        };
    },
    getters: {

    },

    actions: {

    },
});
