import {Room, supportsVP9, supportsAV1, VideoPresets} from 'livekit-client';
//import {supportsH265 } from 'livekit-client/src/room/utils.ts';
//import {supportsH265 } from '../../../node_modules/livekit-client/dist/src/room/utils';
import { useUsersStore } from '../users/usersStore.ts';
import { rtcRoom } from 'src/room/webrtc/rtcRoom.ts';
import {useRtcStore} from 'src/room/webrtc/rtcStore';
import { useRtcToolbarStore } from 'src/room/webrtc/rtcToolbarStore.ts';

let elementMapping: { [k: string]: MediaDeviceKind } = {
  'audio-output': 'audiooutput',
} as const;
export const settings = {
  // room: null as Room|null,
  //defaultDevices: new Map(),
  defaultDevices: new Map<MediaDeviceKind, string>([['audioinput', 'default']]),

  //   elementMapping2: { [k: string]: MediaDeviceKind } = {
  //   'video-input': 'videoinput',
  //   'audio-input': 'audioinput',
  //   'audio-output': 'audiooutput',
  // } as const,
  //elementMapping: { [k: string]: MediaDeviceKind } as const ,//= { 'audio-output': 'audiooutput' },


  populateSelect(element: HTMLSelectElement, devices: MediaDeviceInfo[], selectedDeviceId?: string) {
    // clear all elements
    element.innerHTML = '';

    for (const device of devices) {
      const option = document.createElement('option');
      option.text = device.label;
      option.value = device.deviceId;
      if (device.deviceId === selectedDeviceId) {
        option.selected = true;
      }
      element.appendChild(option);
    }
  },

  handleDeviceSelected: async (e: Event) => {
    const deviceId = (<HTMLSelectElement>e.target).value;
    const elementId = (<HTMLSelectElement>e.target).id;
    // @ts-ignore
    const kind = settings.elementMapping[elementId];
    if (!kind) {
      return;
    }
    console.log(deviceId , elementId , kind)
    settings.defaultDevices.set(kind, deviceId);
    if (rtcRoom.room) {
     // if(rtcRoom.room.localParticipant.isCameraEnabled)
     //await rtcRoom.disableVideo()
     await rtcRoom.room.switchActiveDevice(kind, deviceId , true);
     //await rtcRoom.toggleVideo()
    }
  },

  async handleDevicesChanged() {


    elementMapping = {
      'audio-output': 'audiooutput',
    };
    const us = useUsersStore();
    useRtcToolbarStore().audioInputs=[]
    useRtcToolbarStore().videoInputs=[]
    if (us.perm.video) {

      elementMapping['video-input'] = 'videoinput';
    }
    if (us.perm.audio) {

      elementMapping['audio-input'] = 'audioinput';
    }
    await Promise.all(
      Object.keys(elementMapping).map(async id => {
        console.log(id);

        const kind = elementMapping[id];
        if (!kind) {
          return;
        }
        console.log(kind);
        try{
          const devices = await Room.getLocalDevices(kind);
          if (devices &&  devices.length > 0 ) {
            console.log(devices);
            console.log(kind);
            if(kind === 'audioinput') {
              useRtcToolbarStore().audioInputs=devices;
            }
            if(kind === 'videoinput') {
              useRtcToolbarStore().videoInputs=devices;
            }

            const element = document.getElementById(id) as HTMLSelectElement;
            if (element) this.populateSelect(element, devices, this.defaultDevices.get(kind));
          }
        }catch(err) {
          console.log(err);
        }


      })
    );

  },

  async handleActiveDeviceChanged(kind: MediaDeviceKind, deviceId: string) {
    if (!rtcRoom.room) return;
    const devices = await Room.getLocalDevices(kind);
    const element = <HTMLSelectElement>document.getElementById(
      Object.entries(elementMapping)
        .map(([key, value]) => {
          if (value === kind) {
            return key;
          }
          return undefined;
        })
        .filter(val => val !== undefined)[0]
    );
    settings.populateSelect(element, devices, deviceId);
  },

  addCodec(){
    const rtcStore=useRtcStore()
    rtcStore.videoPresets=[]
    let i=1;
    Object.entries(VideoPresets).forEach((a)=>{
      const t=a[1].width +' * '+a[1].height;
      const o= {
        label: t,
        code: i,
      }

      rtcStore.videoPresets.push(o as never)
      i++
      console.log(a[1].width  )
    })

    console.log(VideoPresets)

    if (supportsVP9()) {
      rtcStore.codecOption.push('vp9')
    }
    if (supportsAV1()) {
      rtcStore.codecOption.push('av1' )
    }
    // if (supportsH265()) {
    //   rtcStore.codecOption.push('h265')
    // }

    const screenPresets=[]

    screenPresets.push({
      label: '600 * 400',
      code:1,
      w:600,
      h:400
    })
    screenPresets.push({
      label: '800 * 550',
      code:2,
      w:800,
      h:550
    })
    screenPresets.push({
      label: '1280 * 720',
      code:3,
      w:1280,
      h:720
    })
    screenPresets.push({
      label: '1600 * 1000',
      code:4,
      w:1600,
      h:1000
    })
    screenPresets.push({
      label: '1920 * 1080',
      code:5,
      w:1920,
      h:1080
    })
    // @ts-ignore
    rtcStore.screenPresets=screenPresets
  }
};
