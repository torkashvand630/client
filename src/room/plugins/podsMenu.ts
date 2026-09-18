import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import {piIcon} from "@/ui/icons";
import {useChatStore} from "@/room/chat/chatStore.ts";


const User = piIcon('user');
const CreditCard = piIcon('credit-card');
const Blank = piIcon('blank');

const podsMenu ={
    getMenu(pod : PodInstance , zone : PodZone){
        switch(pod.type){
            case 'attendees':
                return this.user()
            case 'chat':
                return this.chat()
            default:
                return [];

        }
    },
    user(){
        return []
    },
    chat(){
        let list =[]
        list=[

            {
                label: useChatStore().timestampsVisible ? 'hide timestamp' : 'show timestamp',
                icon: 'lucide:alarm-clock',
                // color: 'warning',
                command: () => {
                    useChatStore().timestampsVisible = !useChatStore().timestampsVisible

                    //layout.setMainPod(pod)
                }

            }
        ]
        return list
    },
    chat2(){
        let list =[]
        list=[

            {
                label: 'Notifications',
                items: [
                    {label: 'Enable notifications', icon: Blank},

                ]
            }
        ]
        return list
    },

}
export default podsMenu;