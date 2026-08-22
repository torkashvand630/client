import { useUsersStore } from '../../../users/usersStore.ts';
import type { MessageRequest, RaiseHand } from '@/model/messaging_pb.ts';
//import hub from 'src/room/plugins/hub';
import { useRtcStore } from '@/room/webrtc/rtcStore.ts';

const raiseHand = {
  iconClick: function() {
    const us = useUsersStore();
    console.log('r');
    if (us.raiseHandColor != '') {
      return;
    }
    console.log('r');
    const resp = {
      message: {
        case: 'raiseHand',
        value: {
          userId: us.me.id,
        } as RaiseHand,
      },
    } as MessageRequest;
    //hub.send(resp);
  },

  receive(m: RaiseHand): any {
    const us = useUsersStore();
    console.log(m);
    if (!m) return;
    const id = m.userId;
    if (!id) return;
    if (id == us.me.id) {
      us.raiseHandColor = 'orange';
      setTimeout(() => {
        us.raiseHandColor = '';
      }, 30000);
    }
    const user = us.users.get(id);
    if (user) {
      user.raiseHand = true;
      setTimeout(() => {
        if (user) user.raiseHand = false;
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
      rtcUser.raiseHand = true;
      setTimeout(() => {
        if (rtcUser) rtcUser.raiseHand = false;
      }, 30000);
    }
  },
};
export default raiseHand;
