//import axios from 'axios';
//import { EditorHost } from '@blocksuite/block-std';

const appData = {
  appStatus: 1,
  personID: '1',
  meet: {
    title: '',
    ID: 1,
    status: null,
  },

  token: '',
  isMobile: false,
  isMobileAndTablet: false,
  isTouch: false,
  mediaServer: '',
  host: '',
  lang: 'default',
  wsUrl: '',
  screenShareSupport: navigator.mediaDevices && 'getDisplayMedia' in navigator.mediaDevices,
  config: {
    host: '', //'http://192.168.1.181:8000',//default' , // 'http://localhost:8000',
    lang: 'en',
    siteName: 'learn100',
    maxUserCountInRoom: 200,

    demo_meet_id: 1,
    replace_server_sfu_url: false,
    AllowWebrtcConfig:true,

    // sfu_frameRate: 8, //value must be 5 ...  25
    // sfu_video_quality: 3, // value must be 1 ...  9
    //
    // sfu_share_screen_resolution: {
    //   width: 1600,
    //   height: 800,
    //   frameRate: 7,
    // },

    socketUseJson: true,
    log: true,
    ClientBuildVersion: 15,
  },
};
export default appData;
