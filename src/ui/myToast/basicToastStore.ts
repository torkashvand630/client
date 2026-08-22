import { defineStore } from 'pinia';

export const useBasicToast = defineStore('basicToast', {
    state: () => {
        return {
            message: {value:'' , type:'success' , summary:'Info'},
        };
    },
    actions: {},
});
