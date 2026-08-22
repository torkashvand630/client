import type {MessageRequest, UserReactionRequest, UserReactionResponse} from "@/model/messaging_pb.ts";
//import hub from "src/room/plugins/hub.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import {useRtcStore} from "@/room/webrtc/rtcStore.ts";
import signalHelper from "@/room/plugins/signalHelper.ts";

const userReactionService={
    send(reaction: number){
        console.log(reaction);
        // const resp = {
        //     message: {
        //         case: 'UserReactionRequest',
        //         value: {
        //             Reaction: reaction,
        //         } as UserReactionRequest,
        //     },
        // } as MessageRequest;
        const cm ={
                Reaction: reaction,
            } as UserReactionRequest
        signalHelper.sendMessage("UserReactionRequest" , cm)
        //hub.send(resp);
    },
    receive(m: UserReactionResponse): any {
        const us = useUsersStore();
        console.log(m);
        if (!m) return;
        const id = m.UserId;
        if (!id) return;
        if (id == us.me.id) {
            us.raiseHandColor = 'orange';
            setTimeout(() => {
                us.raiseHandColor = '';
            }, 30000);
        }
        const user = us.users.get(id);
        if (user) {
           // user.raiseHand = true;
            user.reaction=m.Reaction;
            setTimeout(() => {
                //if (user) user.raiseHand = false;
                if (user && user.reaction===m.Reaction) user.reaction = 0;
            }, 30000);

            if (us.me.role && id != us.me.id) {
                us.raiseHandColor = 'red';
                setTimeout(() => {
                    us.raiseHandColor = '';
                }, 10000);
            }
        }

        const rtcUser = useRtcStore().users.get(id);
        if (rtcUser) {
            //rtcUser.raiseHand = true;
            rtcUser.reaction=m.Reaction;
            setTimeout(() => {
                if (rtcUser && rtcUser.reaction == m.Reaction ) rtcUser.reaction = 0;
            }, 30000);
        }
    },

}
export default userReactionService;
