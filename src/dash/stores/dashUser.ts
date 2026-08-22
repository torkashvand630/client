import { defineStore } from 'pinia';
import { UserInfo } from '../UserInfo';

//let u=new UserInfo("h")
export const useDashUserStore = defineStore('dashuser', {
    state: () => {
        return {
            count: 0 as number,
            // for initially empty lists
            userList: [] as UserInfo[],
            // for data that is not yet loaded
            user: {} as UserInfo,
        };
    },
    actions: {
        increment() {
            this.count++;
            if (this.user) this.user.Role = this.user.Role! + 1;
        },
    },
});
