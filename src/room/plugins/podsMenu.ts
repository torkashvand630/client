import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import { piIcon } from "@/ui/icons";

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
        let list =[]
        list=[

            {separator: true},
            {
                label: 'Notifications',
                items: [
                    {label: 'Enable notifications', icon: Blank},

                ]
            }
            ]
        return list
    },
    chat(){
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