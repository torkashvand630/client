import {
  LogLevel,
  MediaDeviceFailure,
  Participant,
  ParticipantEvent,
  Room,
  type RoomConnectOptions,
  RoomEvent,
  type RoomOptions,
  setLogLevel,
  Track,
  type VideoCodec,
  VideoPresets,
} from 'livekit-client';
import {useRtcStore} from 'src/room/webrtc/rtcStore';
import {useUsersStore} from 'src/room/users/usersStore';
import {useJoinStore} from 'src/room/join/joinStore';
import {rtcManager} from './manager';
//import { Notify } from 'quasar';
// @ts-ignore
import urlParser from '../../plugins/urlParser';
//import {sleep} from 'src/room/professionalWhiteboard/util.ts';
import {useLocalStore} from 'src/stores/localStore';
import {FormatString} from 'src/room/webrtc/utils.ts';
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
//import { evaCloseCircle } from '@quasar/extras/eva-icons';
setLogLevel(LogLevel.error);

export const rtcRoom = {
  room: null as Room | null,

  url: '',
  token: '',
  videoCountLimit: 3,

  allowPublishVideo() {
    const rtcStore = useRtcStore();
    let count= 0;
    rtcStore.users.forEach(user => {
      if (user.videoTrack) count++
    })
    if (rtcStore.mediaFile!='') count++
    if (rtcStore.screenVideoTrack) count++
    console.log(' video track count :: ' , count);
    if ( count >= rtcRoom.videoCountLimit){
      const t = useLocalStore().get;
      let m = t('videoCountLimitMessage');
      let message = FormatString(m , rtcRoom.videoCountLimit+'')

      useBasicToast().message.type='success';
      useBasicToast().message.value=message;

      return false
    }
    return true;


  },

  toggleAudio: async () => {
    const rtcStore = useRtcStore();
    if (!rtcRoom.room) {
      return;
    }

    rtcStore.tmpDisableMic = true;
    setTimeout(() => {
      rtcStore.tmpDisableMic = false;
    }, 2500);

    //  await sleep(4000)

    const enabled = rtcRoom.room.localParticipant.isMicrophoneEnabled;
    const us = useUsersStore();
    // setButtonDisabled(, true);
    if (!enabled) {
      if (!us.perm.audio) {
        return;
      }
    }
    //  uiElement.mic.disabled = true
    // await currentRoom.localParticipant.setMicrophoneEnabled(!enabled);
    if (enabled) {
      const tt = await rtcRoom.room?.localParticipant.getTrackPublication(Track.Source.Microphone);
      if (tt) {
        const t = tt.track?.mediaStreamTrack;
        if (t) await rtcRoom.room?.localParticipant.unpublishTrack(t);
      }
    } else {
      await rtcRoom.room?.localParticipant.setMicrophoneEnabled(true);
    }

    // updateButtonsForPublishState()
  },

  disableAudio: async () => {
    // const tracks = await createLocalTracks({
    //     audio: true,
    //     video: true,
    // });
    // tracks[0].constraints.echoCancellation=false

    if (!rtcRoom.room) {
      return;
    }
    const enabled = rtcRoom.room.localParticipant.isMicrophoneEnabled;

    if (!enabled) return;
    //uiElement.mic.disabled = true
    // await currentRoom.localParticipant.setMicrophoneEnabled(!enabled);
    const tt = await rtcRoom.room?.localParticipant.getTrackPublication(Track.Source.Microphone);
    if (tt) {
      const t = tt.track?.mediaStreamTrack;
      if (t) await rtcRoom.room?.localParticipant.unpublishTrack(t);
    }
  },

  toggleVideo: async () => {
    const rtcStore = useRtcStore();
    if (!rtcRoom.room) {
      return;
    }
    rtcStore.tmpDisableCamera = true;
    setTimeout(() => {
      rtcStore.tmpDisableCamera = false;
    }, 2500);
    const us = useUsersStore();
    const enabled = rtcRoom.room.localParticipant.isCameraEnabled;
    if (!enabled) {
      if (!us.perm.video) {
        // setButtonDisabled('mute-video', false)
        return;
      }
      if(!rtcRoom.allowPublishVideo()) return;
    }
    // uiElement.camera.disabled = true
    // await currentRoom.localParticipant.setCameraEnabled(!enabled);
    if (enabled) {
      const tt = await rtcRoom.room?.localParticipant.getTrackPublication(Track.Source.Camera);
      if (tt) {
        const t = tt.track?.mediaStreamTrack;
        if (t) await rtcRoom.room?.localParticipant.unpublishTrack(t);
      }
    } else {
      await rtcRoom.room.localParticipant.setCameraEnabled(true);
    }
  },

  playLocalVideo(v : MediaStreamTrack){
    const us = useUsersStore();
    if(!us.perm.player){
      return;
    }
    //console.log(v)

    //const videoTrack = await createLocalVideoTrack();
  // let r =defineOptions();
  //   r.source ="hhhhhhhhh"

    rtcRoom.room?.localParticipant.publishTrack(v, {stream:'mediaFile'});
  },

  disableVideo: async () => {
    if (!rtcRoom.room) {
      return;
    }

    const enabled = rtcRoom.room.localParticipant.isCameraEnabled;
    if (!enabled) return;
    //  uiElement.camera.disabled = true

    // await currentRoom.localParticipant.setCameraEnabled(!enabled);
    const tt = await rtcRoom.room?.localParticipant.getTrackPublication(Track.Source.Camera);
    if (tt) {
      const t = tt.track?.mediaStreamTrack;
      if (t) await rtcRoom.room?.localParticipant.unpublishTrack(t);
    }
  },

  shareScreen: async () => {
    const rtcStore = useRtcStore();
    if (!rtcRoom.room) {
      return;
    }
    rtcStore.tmpDisableScreen = true;
    setTimeout(() => {
      rtcStore.tmpDisableScreen = false;
    }, 2500);
    const us = useUsersStore();
    const enabled = rtcRoom.room.localParticipant.isScreenShareEnabled;
    if (!enabled) {
      if (!us.perm.screen) {
        return;
      }
      if(!rtcRoom.allowPublishVideo()) return;
    }
    const resolution = {
      width: rtcStore.screenPresetsValue.w,
      height: rtcStore.screenPresetsValue.h,
      frameRate: rtcStore.screenFrameRateValue,
    }

    //appData.config.sfu_share_screen_resolution.frameRate = 10;//
    try {
      await rtcRoom.room?.localParticipant.setScreenShareEnabled(!enabled, {
        audio: true,
        resolution: resolution,
      });
    } catch (e) {
      console.error(e);
    }
  },

  disableScreen: async () => {
    if (!rtcRoom.room) {
      return;
    }
    const enabled = rtcRoom.room?.localParticipant.isScreenShareEnabled;
    if (!enabled) return;

    //  uiElement.screen.disabled = true
    await rtcRoom.room?.localParticipant.setScreenShareEnabled(!enabled, {
      audio: true,
    });
  },

  setTokenAndUrl(urlBase: string, token: string) {
    rtcRoom.url = urlParser.GetSfuHost(urlBase); // $$$('url').value;
    console.log(this.url);
    rtcRoom.token = token;
  },

  connectWebrtc: async () => {
    console.log('try connect to media server');
    const rtcStore = useRtcStore()
    if (rtcRoom.room) {
      console.warn('currentRoom is exist ');
      return;
    }

    const simulcast = false;
    const dynacast = false;
    const forceTURN = false;
    const adaptiveStream = false;
    const shouldPublish = false;
    const preferredCodec = rtcStore.codecValue as VideoCodec;

    const roomOpts: RoomOptions = {
      adaptiveStream,
      dynacast,
      publishDefaults: {
        simulcast,
        videoSimulcastLayers: [VideoPresets.h216],
        videoCodec: preferredCodec || 'vp8',
      },
      videoCaptureDefaults: {
        resolution: VideoPresets.h216.resolution,
      },
      audioCaptureDefaults: {
        echoCancellation: true,
        noiseSuppression: true,
      },
    };

    if (
      roomOpts.publishDefaults?.videoCodec === 'av1' ||
      roomOpts.publishDefaults?.videoCodec === 'vp9'
    ) {
      roomOpts.publishDefaults.backupCodec = true;
    }


    let resollution = VideoPresets.h360.resolution;

    //switch (appData.config.sfu_video_quality) {
    switch (rtcStore.videoPresetsValue.code) {
      case 1:
        resollution = VideoPresets.h90.resolution;
        break;
      case 2:
        resollution = VideoPresets.h180.resolution;
        break;
      case 3:
        resollution = VideoPresets.h216.resolution;
        break;
      case 4:
        resollution = VideoPresets.h360.resolution;
        break;
      case 5:
        resollution = VideoPresets.h540.resolution;
        break;
      case 6:
        resollution = VideoPresets.h720.resolution;
        break;
      case 7:
        resollution = VideoPresets.h1080.resolution;
        break;
      case 8:
        resollution = VideoPresets.h1440.resolution;
        break;
      case 9:
        resollution = VideoPresets.h2160.resolution;
        break;
    }
    //resollution.aspectRatio=9/16
    // resollution.width=150
    // resollution.height =500
    //resollution = VideoPresets.h2160.resolution;
    // @ts-ignore
    roomOpts.videoCaptureDefaults.resolution = resollution;

    //resollution.frameRate = appData.config.sfu_frameRate;
    resollution.frameRate = rtcStore.frameRateValue;
    const connectOpts = {
      autoSubscribe: true,
    };
    console.log(roomOpts)
    await rtcRoom.connectToRoom(roomOpts, connectOpts, shouldPublish);
  },

  connectToRoom: async (roomOptions?: RoomOptions, connectOptions?: RoomConnectOptions, shouldPublish?: boolean): Promise<Room | undefined> => {
    const room = new Room(roomOptions);

    await room.prepareConnection(rtcRoom.url, rtcRoom.token);
    //room.options.audioCaptureDefaults.echoCancellation = false
    //room.options.audioCaptureDefaults.noiseSuppression = false

    room
      .on(RoomEvent.ParticipantConnected, rtcRoom.participantConnected)
      .on(RoomEvent.ParticipantDisconnected, rtcRoom.participantDisconnected)
      // .on(RoomEvent.DataReceived, handleData)
      .on(RoomEvent.Disconnected, rtcRoom.handleRoomDisconnect)
      //.on(RoomEvent.Reconnecting, () => )
      .on(RoomEvent.Reconnected, () => {
        //appActions.onConnectToRoom()
        // appendLog('Successfully reconnected. server', room.engine.connectedServerAddress)
        // webRtcControler.onConnectToRoom(); //gggg
      })
      .on(RoomEvent.TrackStreamStateChanged, (pub, streamState, participant) => {
      })
      .on(RoomEvent.LocalTrackPublished, (pub, participant) => {
        rtcManager.AddTrackPublication(null, pub, participant);
      })
      .on(RoomEvent.LocalTrackUnpublished, (pub, participant) => {
        rtcManager.removeTrackPublication(null, pub, participant);
      })
      .on(RoomEvent.RoomMetadataChanged, metadata => {
      })
      .on(RoomEvent.MediaDevicesChanged, () => console.warn('MediaDevicesChanged1'))
      .on(RoomEvent.AudioPlaybackStatusChanged, () => {
        console.warn(' AudioPlaybackStatusChanged : ' + room.canPlaybackAudio);
      })
      .on(RoomEvent.MediaDevicesError, e => {
         const failure = MediaDeviceFailure.getFailure(e)
        console.error(e)
        console.error(failure)
         let mes=failure?.toString()
        if(mes){
          const t=useLocalStore().get
          let message = useLocalStore().get(mes)

          if(message != undefined && message!='' ) mes=message
          useBasicToast().message.type='warn';
          // @ts-ignore
          useBasicToast().message.value=mes;
        }


      })
      .on(RoomEvent.ConnectionQualityChanged, (quality, participant) => {
      })
      .on(RoomEvent.TrackSubscribed, (_track, pub, participant) => {
        rtcManager.AddTrackPublication(_track, pub, participant);
        setTimeout(() => {
          rtcManager.AddTrackPublication(_track, pub, participant);
        }, 500);
      })
      .on(RoomEvent.TrackUnsubscribed, (_track, pub, participant) => {
        rtcManager.removeTrackPublication(_track, pub, participant);
      })
      .on(RoomEvent.SignalConnected, async () => {
      });
    try {
      await room.connect(rtcRoom.url, rtcRoom.token, connectOptions);
    } catch (error) {
      console.log(error);
      return;
    }
    rtcRoom.room = room;
    // currentRoom = room
    // window.currentRoom = room
    // setButtonsForState(true)

    room.remoteParticipants.forEach(participant => {
      rtcRoom.participantConnected(participant);
    });
    rtcRoom.participantConnected(room.localParticipant);
    //appActions.room2 = room

    useJoinStore().connectionState.rtcConnected = true;
    useRtcStore().localParticipant = room.localParticipant;
    return room;
  },

  disconnectRoom: () => {
    console.log('disconnect from webrtc server ........................... 222');
    if (rtcRoom.room) {
      rtcRoom.room?.disconnect();
    }
    useRtcStore().reset
  },

  participantConnected(participant: Participant) {
    participant
      // .on(ParticipantEvent.TrackMuted, pub => {
      //   //renderParticipant(participant)
      // })
      // .on(ParticipantEvent.TrackUnmuted, pub => {
      //   //renderParticipant(participant)
      // })
      .on(ParticipantEvent.IsSpeakingChanged, () => {
        const {identity, name} = participant;
        rtcRoom.speakingChanged(identity , participant.isSpeaking)

      })
      .on(ParticipantEvent.ConnectionQualityChanged, () => {
        // renderParticipant(participant);
      });
  },

  participantDisconnected(participant: Participant) {
    const {identity} = participant;
    useRtcStore().users.delete(identity);
    useRtcStore().users.delete(identity+'mediaFile');
  },

  speakingChanged(identity: string , isSpeaking: boolean){
    let obj = document.getElementById(`name-${identity}`);
    if (obj) {
      if (isSpeaking) {
        obj.classList.add('isSpeaking');
      } else {
        obj.classList.remove('isSpeaking');
      }
    }

    obj = document.getElementById(`userItemMic-${identity}`);
    if (obj) {
      if (isSpeaking) {
        obj.classList.add('isSpeaking');
      } else {
        obj.classList.remove('isSpeaking');
      }
    }
  },

  handleRoomDisconnect() {
    console.log('disconnect from webrtc server ........................... 111');
    useJoinStore().connectionState.rtcConnected = false;
    useRtcStore().users.clear();
    rtcRoom.room = null;
  },
};
