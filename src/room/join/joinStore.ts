import { defineStore } from 'pinia';
//import urlParser from "src/plugins/urlParser";
import UrlParam from 'src/plugins/urlParam';
//import {joinRoom, latestJoinInfo} from 'src/room/join/joinRoom';
//import { MeetInfo } from 'src/room/model/model_pb';
import type {JoinByLatestInfoRequest, MeetInfoResponse} from 'src/model/aqiModel_pb';

export const useJoinStore = defineStore('join', {
  state: () => {
    return {
      param: new UrlParam(),
      meet: {} as MeetInfoResponse,
      message: '',
      userName: '',
      showJoinBtn: false,
      disableJoinBtn: false,
      showFormInput: false,
      showJoinPanel: true,
      connectionState: {
        getMeetInfo: false,
        wsFirstConnected: false,
        wsConnected: false,
        rtcConnected: false,
      },
      submitting: false,
      latestJoinInfoEnable:false,
      latestJoinInfo: {} as JoinByLatestInfoRequest
    };
  },
  actions: {},
});
