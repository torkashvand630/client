import {
  LocalAudioTrack,
  LocalParticipant,
  LocalTrack,
  LocalTrackPublication,
  RemoteAudioTrack,
  RemoteParticipant,
  RemoteTrack,
  RemoteTrackPublication,
  Room,
  Track,
} from 'livekit-client';
import { useRtcStore } from './rtcStore.ts';
import Kind = Track.Kind;
import { TmpUser } from './tmpUser.ts';
import panelManager from '../panelManager/panelManager';
import { rtcRoom } from 'src/room/webrtc/rtcRoom';
import { useUsersStore } from 'src/room/users/usersStore.ts';
//import manager from 'src/room/professionalWhiteboard/manager.ts';
import { useLayoutStore } from 'src/room/layout/layoutStore.ts';
import activity from "src/room/plugins/activity.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import {podRegistry} from "@/room/layout/podRegistry.ts";

export const rtcManager = {
  AddTrackPublication(track2: RemoteTrack | LocalTrack | null, publication: RemoteTrackPublication | LocalTrackPublication, participant: RemoteParticipant | LocalParticipant) {
    activity.set()
    let { identity, name } = participant;
    console.log(publication);
    console.log(participant);
    console.warn(track2);
    //publication.track?.setMaxListeners(301)

    const track = publication.track;

    if (!track) return;


    if (publication.source == Track.Source.ScreenShare || publication.source == Track.Source.ScreenShareAudio) {
      this.AddScreenShare(publication, participant);
      return;
    }
    const isVideo = track?.kind == Kind.Video;
    const store = useRtcStore();
    const isMediaFile = publication.trackInfo?.stream == 'mediaFile';

    //if (track?.kind == Kind.Audio) isVideo = false

    // const BaseUser = useUsersStore().users.get(identity);
    // if (!BaseUser) return;
    // if (!BaseUser.permission?.audio && !isVideo) return;
    // if (!BaseUser.permission?.video && isVideo) return;


    const prevUserCount = store.users.size;
    if (isMediaFile) {
      if (publication.isLocal) {
        if (isVideo) {
          store.pinLocalMediaFile = true;
          if (store.pinUser) {
            //store.unPinBoxRef && store.pinUser?.ref && store.unPinBoxRef.insertBefore(store.pinUser?.ref, store.unPinBoxRef.firstChild)
            store.pinUser.isPin = false;
            store.pinUser = null;
          }
         // store.pinBoxRef && store.localFileRef && store.pinBoxRef.appendChild(store.localFileRef)
        }
        store.getVideoSize
        return;
      }
      identity = identity + 'mediaFile';
    }
    if (identity == useUsersStore().me.id) {
      if (isVideo) store.activeLocalCamera = true;
      else store.activeLocalMic = true;

    }

    let tmpUser = store.users.get(identity);
    if (!tmpUser) {
      tmpUser = new TmpUser(identity, name);
      if (participant.isLocal) tmpUser.isLocal = true;
      store.users.set(identity, tmpUser);
    }
    tmpUser.isMediaFile = isMediaFile;

    if (isVideo) {
      tmpUser.videoTrack = track;
      tmpUser.videoWidth = publication.trackInfo?.width || 10;
      tmpUser.videoHeight = publication.trackInfo?.height || 10;
      tmpUser.ratio=tmpUser.videoWidth / tmpUser.videoHeight;
      if (tmpUser.videoElement) track.attach(tmpUser.videoElement);
      if (isMediaFile && !store.pinLocalMediaFile) {
        if (store.pinUser) {
         // store.unPinBoxRef && store.pinUser?.ref && store.unPinBoxRef.insertBefore(store.pinUser?.ref , store.unPinBoxRef.firstChild)
          store.pinUser.isPin = false;
        }
        tmpUser.isPin = true;
        store.pinUser = tmpUser;
        //store.pinBoxRef && tmpUser.ref && store.pinBoxRef.appendChild(tmpUser.ref)
      }
    } else {
      tmpUser.audioTrack = track;
      if (tmpUser.audioElement) track.attach(tmpUser.audioElement);
    }
    store.getVideoSize
    if (1) return;
    const layoutId = useLayoutStore().selected.id;
    //if (prevUserCount == 0 && (layoutId == 4 || layoutId == 2)) manager.setViewport(1).then();
  },

  removeTrackPublication(track2: RemoteTrack | LocalTrack | null, publication: RemoteTrackPublication | LocalTrackPublication, participant: RemoteParticipant | LocalParticipant) {
    activity.set()
    let { identity, name } = participant;
    console.warn(publication);

    const track = publication.track;
    if (!track) return;
    if (publication.source == Track.Source.ScreenShare || publication.source == Track.Source.ScreenShareAudio) {
      this.removeScreenShare();
      panelManager.ReternFromScreenShare();
      return;
    }
    const store = useRtcStore();
    const isVideo = track?.kind == Kind.Video;

    const isMediaFile = publication.trackInfo?.stream == 'mediaFile';
    if (isMediaFile) {
      if (publication.isLocal) {
        if (isVideo) {
          store.pinLocalMediaFile = false;
        }
        store.getVideoSize
        return;
      }
      identity = identity + 'mediaFile';
    }

    try {
      track.detach();
    } catch {
    }


    if (identity == useUsersStore().me.id) {
      if (isVideo) store.activeLocalCamera = false;
      else store.activeLocalMic = false;
    }


    const prevUserCount = store.users.size;
    const tmpUser = store.users.get(identity);
    if (!tmpUser) {
      return;
    }
    //(track as RemoteAudioTrack).setVolume(10)

    if (isVideo) {
      tmpUser.videoTrack = null;
      tmpUser.videoHeight=0;
      tmpUser.videoWidth=0;
      tmpUser.ratio=0.1
      tmpUser.isPin = false;
      if (store.pinUser && store.pinUser.id == identity) {

        //store.unPinBoxRef && tmpUser.ref && store.unPinBoxRef.appendChild(tmpUser.ref)
        store.pinUser = null;
      }
    } else {
      tmpUser.audioTrack = null;
      rtcRoom.speakingChanged(identity,false)
    }
    if (tmpUser.videoTrack == null && tmpUser.audioTrack == null) store.users.delete(identity);
    store.getVideoSize
    if(1) return;

    const layoutId = useLayoutStore().selected.id;
    //if (prevUserCount == 1 && (layoutId == 4 || layoutId == 2)) manager.setViewport(1).then();
  },

  AddScreenShare(publication: RemoteTrackPublication | LocalTrackPublication, participant: RemoteParticipant | LocalParticipant) {
    activity.set()
    publication.track?.mediaStreamTrack.addEventListener('ended', () => {
      //rtcRoom.disableScreen()
      panelManager.ReternFromScreenShare();
    });
    const { identity, name } = participant;

    const BaseUser = useUsersStore().users.get(identity);
    if (!BaseUser) return;
    if (!BaseUser.permission?.screen) return;

    const rtcStore = useRtcStore();

    const track = publication.track;
    if (track == undefined) return;
    rtcStore.screenSenderId = identity;
    panelManager.setScreenEnable();
    this.addScreenPod()
    if (publication.source == Track.Source.ScreenShare) {
      rtcStore.screenVideoTrack = track;
      if (rtcStore.screenVideoElement) {
        track.attach(rtcStore.screenVideoElement);
      }
    }
    if (publication.source == Track.Source.ScreenShareAudio) {
      rtcStore.screenAudioTrack = track;
      if (rtcStore.screenVideoElement && !participant.isLocal) {
        track.attach(rtcStore.screenVideoElement);
      }
    }

    return;
  },

  addScreenPod(){
    const ls = useLayoutMStore()
    ls.addPod('screen', "stage")
    return
    const pods = ls.getStagePods
    if (!pods.some((pod) => pod.type === 'screen')){
      console.warn('screen pod not found :: need to add ScreenPod');
      ls.addPod('screen', "stage")
    }else {
      console.warn('screen pod  found ::no  need to add ScreenPod');
    }
  },

  removeScreenShare() {
    const rtcStore = useRtcStore();
    rtcStore.screenVideoTrack?.detach();
    rtcStore.screenAudioTrack?.detach();
    rtcStore.screenAudioTrack = undefined;
    rtcStore.screenVideoTrack = undefined;
    rtcStore.screenSenderId = '';
   // rtcStore.screenVideoElement = null;
  },
};
