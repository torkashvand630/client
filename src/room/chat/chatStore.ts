import { defineStore } from 'pinia';
//import {Chat} from "src/room/model/model_pb";
import type { Chat } from 'src/model/model_pb';
import {useUsersStore} from 'src/room/users/usersStore.ts';
import {useLocalStore} from 'src/stores/localStore';

export const useChatStore = defineStore('chat', {
  state: () => {
    return {
      inputText: '' as string,
      list: new Map() as Map<string, Map<string, Chat>>,
      unReadMessage: 0 as number,
      current: {}   as Chat,
      currentClone: {} as  Chat,
      replyText: '',
      scrollAreaRef: {},
      tab: 'reply',
      timestampsVisible: false,
      //chatList: { [key: string]: Chat } | null
      isPrivate:false,
      toUserId: '' as string,
     // privateChats : new Map() as Map<string, Map<string, Chat>>,
      privateChatUserIds:[''] as [string],
      btnClass:'',
      pinChatId:'',
      pinChat : null as Chat | null,
      menuRef: null as any,
      newChatId: '',
      activeChanel:'public',
      chanelList:new Map() as Map<string, string>,
      reactionList:new Map() as Map<string,Map<number , number>>,
     // activeChats: new Map() as Map<string, Chat>,

    };
  },
  getters: {

    getPrivateChanel: state => {

       const us=useUsersStore();

      let  res = [{}];
      res.pop()
      for (const [key, value] of state.list) {
        let ids = key.split("-")
        if(ids.length == 2){
          ids.forEach(id=>{
            if (id != us.me.id){
              const u=us.users.get(id)
              if(u){
                const a={userId:id, userName:u.name}
                res.push(a)
              }
            }
          });
        }
      }
      return res
    },
    getActiveChats: state => {
      let list = state.list.get(state.activeChanel)
      if(!list) return new Map<string, Chat>();
      return list
      // if(state.isPrivate){
      //   if(state.privateChats.has(state.toUserId)){
      //     return state.privateChats.get(state.toUserId)
      //   }
      //   else {
      //     return new Map() as Map<string, Chat>
      //   }
      // }else {
      //   return state.chatList
      // }

    },
    getPlaceHolder: state => {
      const t = useLocalStore().get;
      const us=useUsersStore();

      if(state.isPrivate){
        const other =us.users.get(state.toUserId)
        let otherName=''
        if(other) otherName= other.name
        return t('private_chat') + ' : ' + otherName
      }
      else {
        if(!us.perm.chat) return t('chat')
        return t('chatPlaceHolder')
      }
    },
  },
  actions: {
    resetPrivateChanel() {
      console.log('reset private-chanel')
      this.list.forEach((item , key) => {
        if(key!='public'){
          this.list.delete(key)
        }
      })
      this.toUserId=''
      this.activeChanel='public'
      this.isPrivate=false
      console.log('reset private-chanel end')
    },
    setScrollAreaRef(a: any) {
      this.scrollAreaRef = a;
    },
    set(c: Chat) {
      let list = this.list.get(c.Chanel)
      if(list) {
        list.set(c.ID, c)
        if( list.size>400)  this.resizeChatList(list as Map<string, Chat> , c.Chanel);
      }
      this.setChaneList(c)



      // if(c.isPrivate){
      //   const myId=useUsersStore().me.id
      //   if(c.toUserId != myId && c.userId != myId) {
      //     console.error('error in set private chat')
      //     return
      //   }
      //   let other=c.toUserId
      //   if(other==myId){
      //     other=c.userId
      //     if(this.toUserId!=other){
      //       this.btnClass='shake bg-primary'
      //       setTimeout(()=>{
      //         this.btnClass=''
      //       },15000)
      //     }
      //
      //   }
      //
      //   if(this.privateChats.has(other)){
      //     this.privateChats.get(other)?.set(c.ID , c)
      //   }
      //   else {
      //     const  list =new Map<string, Chat>
      //     list.set(c.ID , c)
      //     this.privateChats.set(other , list)
      //   }
      // }else {
      //   this.chatList.set(c.ID, c);
      // }


      // try {
      //   // @ts-ignore
      //   this.scrollAreaRef.setScrollPosition('vertical', 0);
      // } catch (err) {
      //   console.log(err);
      // }
    },
    setChaneList(c: Chat) {
      if(c.IsPrivate){
        const us=useUsersStore()
        let id= c.UserId == us.me.id ? c.ToUserId : c.UserId
        let u = us.users.get(id)
        if(u){
          this.chanelList.set(id , u.name)
        }
      }
    },
    edit(c: Chat) {
      let list = this.list.get(c.Chanel)
      if(list) {
        list.set(c.ID, c)
      }
      this.setChaneList(c)
     /* if(c.isPrivate){
        const myId=useUsersStore().me.id
        if(c.toUserId != myId && c.userId != myId) {
          console.error('error in edit private chat')
          return
        }
        let other=c.toUserId
        if(other==myId){
          other=c.userId
        }

        if(this.privateChats.has(other)){
          this.privateChats.get(other)?.set(c.ID , c)
        }

      }else {
        this.chatList.set(c.ID, c);
      }*/

    },
    delete(c: Chat) {
      let list = this.list.get(c.Chanel)
      if(!list) return;
      list.delete(c.ID)
   /*   if(c.isPrivate){
        const myId=useUsersStore().me.id
        if(c.toUserId != myId && c.userId != myId) {
          console.error('error in delete private chat')
          return
        }
        let other=c.toUserId
        if(other==myId){
          other=c.userId
        }

        if(this.privateChats.has(other)){
          this.privateChats.get(other)?.delete(c.ID )
        }

      }else {
        this.chatList.delete(c.ID);
      }*/

    },

    resizeChatList(m :Map<string, Chat> , chanel: string){
      // let list = [m.entries()].sort((a, b) => (b[1].InsertTime - a[1].InsertTime))
      // console.log(list)

     // const list = Array.from(m.values())
      const list = [...m.values()].sort((a, b) => Number(b.InsertTime - a.InsertTime))
      if(list.length < 300 ) return

      //console.log(list)
      // list.sort((a, b) => Number(b.InsertTime - a.InsertTime))
      console.log(list)
      let m2 :Map<string, Chat> = new Map()
      for(let i= 100 ; i>=0 ; i--){
        const c = list[i]
        m2.set(c.ID, c)
      }
      this.list.set(chanel, m2)
      if(chanel === 'public' && this.pinChatId!=''){
        const c = m.get(this.pinChatId)
        if(c){
          m2.set(c.ID, c)
        }
      }
    }
  },
});
