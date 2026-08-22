import {useChatStore} from "src/room/chat/chatStore.ts";
import type {
    MessageRequest,
    ChatReactionRequest,
    ChatListReactionResponse,
    ChatReactionResponse
} from "src/model/messaging_pb.ts";
//import {VideoPlayerDto} from "src/model/model_pb.ts";
//import hub from "src/room/plugins/hub.ts";
import signalHelper from "src/room/plugins/signalHelper.ts";

const chatReactionService = {
    send( reaction : number): any {
        const chatStore = useChatStore();
        const chatId = chatStore.current.ID;
        if (!chatId || chatId == '')  return;
        if (chatStore.current.IsPrivate) return;

        console.log('Sending chatReaction ' , reaction , chatId);
        // const resp = {
        //     message: {
        //         case: 'ChatReactionRequest',
        //         value: {
        //             ChatID: chatId,
        //             Reaction : reaction,
        //         } as ChatReactionRequest,
        //     },
        // } as MessageRequest;

        const cm = {
            ChatID: chatId,
            Reaction : reaction,
        } as ChatReactionRequest;

        signalHelper.sendMessage("ChatReactionRequest" , cm)
        //signalHelper.send(resp)
        // console.log(resp);
        // hub.send(resp);
        setTimeout(()=>{
            chatStore.menuRef.hide()
        },500)

    },
    getList(m : ChatListReactionResponse):any{
        console.log(m);
        const chatStore = useChatStore();
        if(m.FullList){
           chatStore.reactionList= new Map() as Map<string,Map<number , number>>
        }
        m.List.forEach((item:ChatReactionResponse)=>{
            const id = item.ChatID
            const reaction = item.Reaction
            const count = item.Count
            let list = chatStore.reactionList.get(id)
            if(list){
                list.set(reaction , count)
                let rList = list.get(reaction)
                if(rList){

                }
            }
            else {
                list = new Map() as Map<number , number>;
                list.set(reaction , count)
                chatStore.reactionList.set(id, list)
            }
        })
    }

}
export default chatReactionService
