import {PanelType, type ChatList, type MessageRequest, MessageRequestSchema} from 'src/model/messaging_pb';
import {type Chat, type ChatMessage, ChatMessageType} from 'src/model/model_pb';
import {useChatStore} from 'src/room/chat/chatStore';
//import hub from 'src/room/plugins/hub';
//import {useChatUtilStore} from "src/room/chat/chatUtilStore";
import {useLayoutStore} from "src/room/layout/layoutStore.ts";
import {useSettingsStore} from 'src/room/settings/settingsStore';
import {useUsersStore} from 'src/room/users/usersStore.ts';
import {useUserManagerStore} from 'src/room/users/userManagerStore.ts';
import {usePanelStore} from 'src/room/panelManager/panelStore.ts';
// import list from "src/room/office/list.vue";
// import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import {useLocalStore} from "src/stores/localStore.ts";
import {useToast} from "vue-toastification";
//import {useJoinStore} from "src/room/join/joinStore.ts";
import { create, fromBinary, toBinary, toJson } from "@bufbuild/protobuf";
import signalHelper from "src/room/plugins/signalHelper.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import layout from "@/room/layout/layout.ts";
import {getPod} from "@/room/layout/podRegistry.ts";

// @ts-ignore
const chatService: {
    chatList: { [key: string]: Chat } | null;
    getChatList(m: ChatList): any;
    setPublicList(m: { [key: string]: Chat }): any;
    setPrivateList(m: { [key: string]: Chat }): any
    parse(m: ChatMessage): any;
    send(t: any): any;
    deleteChat(): any;
    edit(): any;
    reply(): any;
    pin(id: string): any;
    getPinChat(m: ChatMessage): any;
    setPinChat(id: string): any;
    getNewChat(m: Chat): any;
    getDelete(m: Chat): any;
    getEdit(m: Chat): any;

    switchPrivateOrPublic(isPrivate: boolean): any,
    switchPrivate(to: string): any,
    openChatPanel(): any,

    stressTest2(): any;
} = {
    chatList: null,
    getChatList(m: ChatList): any {
        console.log(m);
        if (!m) return;
        let chatList = m.chatList;
        if (!chatList) return;
        const map1 = new Map(Object.entries(chatList).sort());
        console.log(map1);
        const chatStore = useChatStore();
        chatStore.list.set(m.chanel, map1)
        if (m.chanel == 'public')
            this.setPinChat(m.pinChatId)

        // this.setPublicList(chatList)
        //
        // let privateList = m.privateChatList;
        // if(!privateList) return;
        // this.setPrivateList(privateList)
        //
        // this.setPinChat(m.pinChatId)
    },
    //
    // setPublicList(m: { [key: string]: Chat }): any {
    //     console.log(m);
    //     const chatStore = useChatStore();
    //     if (!m) return;
    //
    //     const map1 = new Map(Object.entries(m).sort());
    //     chatStore.chatList = map1;
    //
    //     // console.log(chatStore.chatList)
    // },
    // setPrivateList(m: { [key: string]: Chat }): any {
    //     console.log(m);
    //     if (!m) return
    //     const chatStore = useChatStore();
    //     const myId = useUsersStore().me.id
    //     const m2 = Object.entries(m).sort()
    //     if(m2.length===0) return;//important
    //     chatStore.privateChats = new Map<string, Map<string, Chat>>
    //
    //     for (const [key, c] of m2) {
    //         if (c.toUserId != myId && c.userId != myId) {
    //             console.error('error in set private chat')
    //             return
    //         }
    //         let other = c.toUserId
    //         if (other == myId) {
    //             other = c.userId
    //         }
    //
    //         if (chatStore.privateChats.has(other)) {
    //             chatStore.privateChats.get(other)?.set(c.ID, c)
    //         } else {
    //             const list = new Map<string, Chat>
    //             list.set(c.ID, c)
    //             chatStore.privateChats.set(other, list)
    //         }
    //     }
    //     m2.forEach(a => {
    //         // let c = a[1]
    //         //
    //         // if (c.toUserId != myId && c.userId != myId) {
    //         //     console.error('error in set private chat')
    //         //     return
    //         // }
    //         // let other = c.toUserId
    //         // if (other == myId) {
    //         //     other = c.userId
    //         // }
    //         //
    //         // if (chatStore.privateChats.has(other)) {
    //         //     chatStore.privateChats.get(other).set(c.ID, c)
    //         // } else {
    //         //     let list = new Map<string, Chat>
    //         //     list.set(c.ID, c)
    //         //     chatStore.privateChats.set(other, list)
    //         // }
    //
    //     })
    //
    // },

    deleteChat() {
        const us = useUsersStore();
        if (!us.perm.chat || !us.me.role) return;
        // let id = this.messageForDelete
        const chatStore = useChatStore();
        if (chatStore.current.ID == '') return;
        const clone = chatStore.currentClone;
        const c = {} as  Chat
        c.ID = chatStore.current.ID;
        c.IsPrivate = chatStore.isPrivate
        c.ToUserId = clone.ToUserId
        c.UserId = clone.UserId
        c.Chanel = clone.Chanel

        const cm = {} as  ChatMessage
        cm.type = ChatMessageType.delete;
        cm.chat = c;

        // const messQ = {} as  MessageRequest
        // messQ.message.case = 'chatMessage';
        // messQ.message.value = cm;
        // console.log(messQ);
        // hub.send(messQ);
        signalHelper.sendMessage("chatMessage" , cm)
        setTimeout(() => {
            chatStore.menuRef.hide()
        }, 500)
    },

    send(t: any): any {
        if (t.trim() == '') return;
       // if (!useJoinStore().connectionState.wsConnected) return;

        // if(t=='t'){
        //   (async () => await this.stressTest2())();
        // }
        const us = useUsersStore();
        if (!us.perm.chat) return;
        const chatStore = useChatStore();
        const c = {} as  Chat
        c.Text = t;
        c.IsPrivate = chatStore.isPrivate
        c.ToUserId = chatStore.toUserId
        c.Chanel = chatStore.activeChanel

        const cm = {} as  ChatMessage
        cm.type = ChatMessageType.new;
        cm.chat = c;

        //let messQ  : MessageRequest
        // const messQ = {
        //     message :{
        //         value : cm,
        //         case: 'chatMessage',
        //     }
        // } as  MessageRequest;
        // const messQ2 : MessageRequest = create(MessageRequestSchema , {
        //     message:{
        //         value : cm,
        //         case: 'chatMessage',
        //     }
        // })
        // messQ.message.case = 'chatMessage';
        // messQ.message.value = cm;
        //console.log(messQ);
        if (signalHelper.sendMessage("chatMessage" , cm)) {
            setTimeout(() => {
                chatStore.inputText = '';
            }, 1000)
        }

        // (async () => {
        //     let rrr = await hub.send(messQ)
        //     console.error(rrr)
        //     /*if(await hub.send(messQ)) {
        //         setTimeout(()=>{
        //             chatStore.inputText = '';
        //         },1000)
        //     }*/
        // })();


    },

    edit(): any {
        const us = useUsersStore();
        if (!us.perm.chat) return;

        const store = useChatStore();
        const clone = store.currentClone;
        if (clone.ID == '' || clone.Text.trim() == '') return;

        const c = {} as  Chat
        c.Text = clone.Text.trim();
        c.ID = clone.ID;
        c.IsPrivate = store.isPrivate;
        c.ToUserId = clone.ToUserId;
        c.Chanel = clone.Chanel;

        const cm = {} as  ChatMessage
        cm.type = ChatMessageType.edit;
        cm.chat = c;

        //let messQ  : MessageRequest
        // const messQ = {} as  MessageRequest
        // messQ.message.case = 'chatMessage';
        // messQ.message.value = cm;
        // console.log(messQ);
        signalHelper.sendMessage("chatMessage" , cm)
       // hub.send(messQ);
        setTimeout(() => {
            store.menuRef.hide()
        }, 500)
    },

    reply(): any {
        const us = useUsersStore();
        if (!us.perm.chat) return;
        const store = useChatStore();
        const clone = store.currentClone;
        if (clone.ID == '' || clone.Text.trim() == '') return;

        const c = {} as  Chat
        c.Text = store.replyText.trim();
        c.IsReply = true;
        c.ReplyText = store.current.Text.substring(0, 30);
        c.ReplyId = clone.ID;
        c.ReplyUser = clone.UserName;
        c.IsPrivate = store.isPrivate;
        c.ToUserId = store.toUserId;
        c.Chanel = clone.Chanel;

        const cm = {} as  ChatMessage
        cm.type = ChatMessageType.new;
        cm.chat = c;

        //let messQ  : MessageRequest
        // const messQ = {} as  MessageRequest
        // messQ.message.case = 'chatMessage';
        // messQ.message.value = cm;
        // console.log(messQ);
        // hub.send(messQ);
        signalHelper.sendMessage("chatMessage" , cm)
        setTimeout(() => {
            store.menuRef.hide()
        }, 500)
    },

    pin(id: string): any {
        const us = useUsersStore();
        if (!us.me.role || !us.perm.chat) return;
        const store = useChatStore();
        const cm = {} as  ChatMessage
        cm.type = ChatMessageType.pin;
        cm.chat = {} as  Chat
        cm.id = id;

        //let messQ  : MessageRequest
        // const messQ = {} as  MessageRequest
        // messQ.message.case = 'chatMessage';
        // messQ.message.value = cm;
        // console.log(messQ);
        // hub.send(messQ);
        signalHelper.sendMessage("chatMessage" , cm)
        setTimeout(() => {
            store.menuRef.hide()
        }, 500)

    },

    parse(m: ChatMessage): any {
        console.log(m);


        switch (m.type) {
            case ChatMessageType.new:
                if (m.chat) this.getNewChat(m.chat);
                return;
            case ChatMessageType.delete:
                if (m.chat) this.getDelete(m.chat);
                return;
            case ChatMessageType.edit:
                if (m.chat) this.getEdit(m.chat);
                return;
            case ChatMessageType.pin:
                this.getPinChat(m);
                return;
            default:
                console.log('chat message type not found :: return');
                return;
        }
    },

    getPinChat(m: ChatMessage) {
        console.log(m);
        if (!m) return;
        const chatStore = useChatStore();
        let id = m.id;
        this.setPinChat(id)

    },
    setPinChat(id: string) {

        const chatStore = useChatStore();
        chatStore.pinChatId = id;

        if (id == '') {
            chatStore.pinChat = null
            return;
        }
        let list = chatStore.list.get('public')
        if (!list) return;
        let pinChat = list.get(id)
        if (!pinChat) {
            chatStore.pinChat = null
            return;
        }
        chatStore.pinChat = pinChat;
        // try {
        //     // @ts-ignore
        //     chatStore.scrollAreaRef.setScrollPosition('vertical', 0);
        // } catch (err) {
        //     console.log(err);
        // }
    },


    getNewChat: function (m: Chat) {
        const layoutStore = useLayoutStore();
        console.log(m.Text);
        const chatStore = useChatStore();
        chatStore.set(m);
        // let unReadMessage = false;
        // if (layoutStore.id < 4 && !layoutStore.chatShow) {
        //     unReadMessage = true;
        // }
        // if (layoutStore.id > 3 && !useSettingsStore().drawer) {
        //     unReadMessage = true;
        // }
        // if (layoutStore.id > 3 && useSettingsStore().drawer && !layoutStore.sidebarChatShow) {
        //     unReadMessage = true;
        // }
        // if (layoutStore.chatForceMobileShow && layoutStore.id > 3 && usePanelStore().activePanel == PanelType.Conference) {
        //     unReadMessage = false;
        // }
        if(!layoutStore.chatPanelIsVisible)  chatStore.unReadMessage++;

        chatStore.newChatId = m.ID;
        setTimeout(() => {
            if (chatStore.newChatId == m.ID) chatStore.newChatId = '';
        }, 20000)
        if (m.IsPrivate && m.UserId != useUsersStore().me.id) {
            if (m.UserId !== chatStore.toUserId) {
                // console.error('hhhhh');
                const toast = useToast();
                toast(useLocalStore().get('newPrivateMessageToast') + ' :: ' + m.UserName, {
                    rtl: useLocalStore().isRtl,
                    timeout: 15000,
                    closeButton: "button",
                    onClick: function () {
                        chatStore.inputText = ''
                        chatStore.isPrivate = true;
                        chatService.switchPrivate(m.UserId)
                        //console.error(m.userId)
                    },
                });
                //useBasicToast().message.type='success';
                //useBasicToast().message.value=useLocalStore().get('newPrivateMessageToast') + ' :: '+m.userName
            }
        }
    },

    getDelete: function (m: Chat) {
        console.log(m)
        const chatStore = useChatStore();
        const id = m.ID;
        chatStore.delete(m);
        if (id == chatStore.current.ID) {
            chatStore.current = {} as  Chat
            chatStore.currentClone = {} as  Chat

            console.log(chatStore.current);
        }
    },
    getEdit(m: Chat): any {
        const chatStore = useChatStore();
        chatStore.edit(m)

        if (chatStore.pinChatId == m.ID) chatStore.pinChat = m

    },
    switchPrivateOrPublic(isPrivate: boolean): any {
        const store = useChatStore();
        store.inputText = ''
        store.isPrivate = isPrivate;
        if (!isPrivate) {
            store.activeChanel = 'public';
            store.toUserId = ''
            return;
        }

        const managerStore = useUserManagerStore();

        let to = managerStore.permissionModel.userID
        this.switchPrivate(to)

    },
    switchPrivate(to: string): any {
        const store = useChatStore();
        store.inputText = ''
        let my = useUsersStore().me.id
        let chanel = my + '-' + to
        if (to > my) chanel = to + '-' + my
        console.log(chanel)
        store.toUserId = to;
        store.activeChanel = chanel

        chatService.openChatPanel();

        let list = store.list.get(chanel)
        if (list) return;

        const cm = {} as  ChatMessage
        cm.type = ChatMessageType.getList;
        cm.chat = {} as  Chat
        cm.id = chanel;

        //let messQ  : MessageRequest
        // const messQ = {} as  MessageRequest
        // messQ.message.case = 'chatMessage';
        // messQ.message.value = cm;
        // console.log(messQ);
        // hub.send(messQ);
        signalHelper.sendMessage("chatMessage" , cm)
    },
    openChatPanel() {
        const ls = useLayoutMStore();
        useChatStore().unReadMessage = 0;
        let zone = ls.zoneOf('chat')
        if(zone==null){
            let id = layout.bestLayoutID()
            if(id<4) {
                ls.addPod('chat', 'side');
            }
            else {
                const pod = getPod('chat')
                ls.addMobilePod(pod)
            }
        }
        //const panelStore = usePanelStore();

        // const settingStore = useSettingsStore();
        // if (layoutStore.id < 4) {
        //     layoutStore.chatShow = true;
        //     return;
        // }
        // if (panelStore.activePanel == PanelType.Conference && layoutStore.chatForceMobileShow) return;
        // layoutStore.drawer = true;
        // layoutStore.sidebarUsersShow = false;
        //
        // layoutStore.sideBarShow = 1;
        // layoutStore.sidebarChatShow = true;

    },


    /*  stressTest2: async function () {
        console.log('stress test 2')
        const newLine = {
          type: 'board',
          action: 'board',
          p: 0,
          f: 0,
          datastr: '{"type":"line","id":"lljehhc9e9","color":"#0074d9","size":3,"opacity":1,"tool":"Pencil"}'
        }
        const m = {
          type: 'board',
          action: 'board',
          p: 0,
          f: 0,
          datastr: {type: 'child', parent: 'lljehhc9e9', x: 1, y: 1, tool: 'Pencil'}
        }
        let perm = new BoardUpdate({
          data: newLine.datastr
        });
        let resp = new MessageRequest({
          message: {
            case: 'boardUpdate',
            value: perm
          }
        })
        hub.send(resp)

        let y = 1
        let x = 7
        for (let i = 0; i < 6000; i++) {
          await Sleep(50)
          y = y + 5
          if (y > 600) {
            x = x + 10
            y = 1
          }

          m.datastr.y = y
          m.datastr.x = x
          let perm = new BoardUpdate({
            data: JSON.stringify(m.datastr)
          });
          let resp = new MessageRequest({
            message: {
              case: 'boardUpdate',
              value: perm
            }
          })
          hub.send(resp)
        }
      }*/
};

function Sleep(milliseconds: number) {
    return new Promise(resolve => setTimeout(resolve, milliseconds));
}

export default chatService;
