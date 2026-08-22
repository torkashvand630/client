import { defineStore } from 'pinia';
import { TmpUser } from 'src/room/webrtc/tmpUser';
import type { LocalParticipant } from 'livekit-client';
import { LocalTrack, RemoteTrack, VideoPresets } from 'livekit-client';
import {
  calculateColumeCount,
  GetPeerLimitByScreenSize,
} from 'src/room/webrtc/utils.ts';


export const useRtcStore = defineStore('rtc', {
  state: () => {
    return {
      localParticipant: null as LocalParticipant | null,
      users: new Map() as Map<string, TmpUser>,
      style: 'flex', //grid-template-columns: repeat(1, 1fr)',
      //toolbarClass: {camera: 'defIcon', mic: 'defIcon', screen: 'defIcon'},
      tmpDisableCamera: false,
      tmpDisableMic: false,
      tmpDisableScreen: false,
      screenVideoElement: null as HTMLMediaElement | null,
      screenVideoTrack: undefined as RemoteTrack | LocalTrack | undefined,
      screenAudioTrack: undefined as RemoteTrack | LocalTrack | undefined,
      screenSenderId: '',
      codecOption:  ['vp8', 'h264'],
      codecValue: 'vp8',
      videoPresets: [{ label: '320 * 180', code: 2 }],
      videoPresetsValue: { label: '320 * 180', code: 2 },
      frameRateValue: 8,
      screenFrameRateValue: 7,
      screenPresets: [{ label: '1600 * 1000', code: 4, w: 1600, h: 1000 }],
      screenPresetsValue: { label: '1600 * 1000', code: 4, w: 1600, h: 1000 },
      mediaFile: '' as string,
      containerWidth: 100 as number,
      containerHeight: 100 as number,
      pinBoxWidth: 100 as number,
      pinBoxHeight: 100 as number,
      boxWidth: 100 as number,
      boxHeight: 100 as number,
      activeLocalCamera: false,
      activeLocalMic: false,
      hideAudioOnlyItem: false,
      //layout: 'grid',//'speaker'
      pinUser: null as TmpUser | null,
      pinLocalMediaFile: false as boolean,

      muted: false,


    };
  },
  getters: {
    reset: state => {
      state.pinUser = null;
      state.mediaFile = '';
      state.pinLocalMediaFile = false;
      state.users.clear();
    },
    getVideoCount(state): number {
      let c = state.users.size; // this.users.size// obj.childElementCount
      if (state.hideAudioOnlyItem) {
        c = 0;
        state.users.forEach(a => {
          if (a.videoTrack) c++;
        });
      }
      console.log('count ', c);
      if (state.mediaFile != '') c++;
      return c;
    },

    getSortedUsers(state) {
      // const mapSort = new Map([...state.users.entries()].sort((a, b) => b[1].isPin - a[1].isPin ));
      const mapSort = new Map([...state.users.entries()].sort((a, b) => (b[1].ratio - a[1].ratio)));
      //const mapSort = new Map([...state.users.entries()].sort((a, b) => ((b[1].isPin as any) - (a[1].isPin as any)) || (b[1].ratio - a[1].ratio)));
      // const mapSort = [...state.users.entries()];
      //const m2 =mapSort.sort((a, b) => (b[1].isPin - a[1].isPin) || (b[1].ratio - a[1].ratio));
      return mapSort;
    },
    getVideoSize(state): string | undefined {
      // if(!this) return {};
      let count = this.getVideoCount;
      console.log('count :', count);
      if(count==0) return ;

      let w = state.containerWidth;
      let h = state.containerHeight;
      if (state.pinUser || (state.mediaFile != '' && state.pinLocalMediaFile)) {
        count--;
      }

      let limitCount =  GetPeerLimitByScreenSize(w, h, count);

      console.log('limitCount :', limitCount);
      if(!state.pinLocalMediaFile && state.mediaFile!='') limitCount++
      const res = calculateColumeCount(limitCount, h - 1, w - 1);



      const row = res.bestRow;
      console.log('row : ', row);
      let latestUser: TmpUser | null = null;
      let userList = this.getSortedUsers;
      let limitCounter = 0;
      if(!state.pinLocalMediaFile && state.mediaFile!='') limitCounter++
      userList.forEach(a => {
        if (!a.isPin) {
          limitCounter++;
          a.hidden = limitCounter > limitCount;
          //a.hidden=false;
          a.order=limitCounter +1;
          a.w = res.maxWidth;
          a.h = res.maxHeight;
          a.testFF();

         /* let newHeight=res.maxHeight
          if (a.videoTrack) {
            let w = a.videoWidth;
            let h = a.videoHeight;
            let m = w / res.maxWidth;
            let n = h / res.maxHeight;
            let r = m; //Math.max(m,n)
            if (n > m) r = n;
            a.h = h / r;
            a.w = w / r;
             newHeight=h / r
             if (newHeight < res.maxHeight - 25) a.h = newHeight + 25

             latestUser = a as TmpUser;
             console.log(a.name, 'r :: ', r, ' m: ', m, n, ' w', a.w, a.h);
          } else {
            //audio only user
            if (latestUser) {
              a.w = latestUser.w;
              a.h = latestUser.h;
            }
          }*/
        } else {
          a.hidden = false;

          a.w = state.pinBoxWidth;
          a.h = state.pinBoxHeight;

        }
        a.testFF();

      });
      if(state.pinUser){
       // console.log('pin user :', state.pinUser);
       // state.pinBoxRef && state.pinUser.ref && state.pinBoxRef.appendChild(state.pinUser.ref)
      }
      return 'width: ' + res.maxWidth + 'px;' + 'height:' + res.maxHeight + 'px;' + 'order:1;';
    },
    getPinVideoSize(state): string {
      let count = this.getVideoCount;

      let w = state.pinBoxWidth;
      let h = state.pinBoxHeight;
      return 'width: ' + w + 'px;' + 'height:' + h + 'px;';
     /* let res = calculatePinSpace(count, w, h);
      //console.error('res :', res);
      if (state.pinUser) {
        state.pinUser.w = res.w;
        state.pinUser.h = res.h;
      }
      return 'width: ' + res.w + 'px;' + 'height:' + res.h + 'px';*/
    },
    getPinBoxSize(state) {
      if (state.pinUser==null && !state.pinLocalMediaFile) return 0;
      if (state.pinUser != null){
        if (state.mediaFile!= '' || state.users.size > 1) return 70;
        else return 100
      }

      if(state.pinLocalMediaFile){
        if(state.users.size > 0) return 70;
        else return 100
      }
      return 0;

    },
    getUnPinBoxSize(state) {
      if (state.pinUser==null && !state.pinLocalMediaFile) return 100;
      if (state.pinUser != null){
        if (state.mediaFile!= '' || state.users.size > 1) return 30;
        else return 0
      }

      if(state.pinLocalMediaFile){
        if(state.users.size > 0) return 30;
        else return 0
      }
      return 100;

    },
  },
  actions: {
    setVideoElementSize() {
      // if(1) return;
      // const obj = document.getElementById('videosBox') as HTMLElement;
      // if (!obj) return;
      // let numb = this.users.size; // this.users.size// obj.childElementCount
      // if (this.mediaFile != '') numb++;
      // //  console.log("num : ", numb)
      // if (!numb) return;
      // if (numb < 1) return;
      //
      // const w = obj.clientWidth;
      // const h = obj.clientHeight;
      // console.log('w : ', w, ' h : ', h, ' num : ', numb);
      // const res = calculateColumeCount(numb, h - 1, w - 1);
      //
      // const row = res.bestRow;
      // console.log('row : ', row);
      // this.style = 'width: ' + res.maxWidth + 'px;' + 'height:' + res.maxHeight + 'px'; // 'grid-template-columns: repeat(' + row + ', 1fr)';
      // obj.style.gridTemplateColumns = 'repeat(' + row + ',1fr)';
    },
  },
});
