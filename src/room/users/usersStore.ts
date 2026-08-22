import { defineStore } from 'pinia';
import type {Participant, Permission} from 'src/model/model_pb';


export const useUsersStore = defineStore('users', {
  state: () => {
    return {
      me: {} as Participant,
      perm: {} as Permission,
      raiseHandColor: '',
      users: new Map() as Map<string, Participant>,
      unShowNewUser: 0 as number,
      targetEl: '',
      selected : null as Participant | null,
    };
  },
  getters: {
    getSortedUsers: state => {

      //const mapSort = new Map([...state.users.entries()].sort((a, b) => Number(  a[1].id  < b[1].id )));
      // const mapSort = new Map([...state.users.entries()].sort((a, b) => {
      //   if (a[1].role > b[1].role) return -1
      //   if (a[1].role < b[1].role) return 1
      //   if (a[1].name > b[1].name) return 1
      //   if (a[1].name < b[1].name) return -1
      //
      //   return 0;
      // }));
      // // const mapSort = [...state.users.entries()];
      // //const m2 =mapSort.sort((a, b) => (b[1].isPin - a[1].isPin) || (b[1].ratio - a[1].ratio));
      // return mapSort;
    },
  },
  actions: {
    increment() {},
    set(c: Participant) {
      this.users.set(c.id, c);
    }
  },
});
