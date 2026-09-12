import type { VideoPlayerDto } from 'src/model/model_pb';
import { PanelType, type MessageRequest, type OfficeFileSelectRequest, type VideoPlayerStatus } from 'src/model/messaging_pb';
import { usePanelStore } from 'src/room/panelManager/panelStore';
import panelManager from 'src/room/panelManager/panelManager';
import { usePlayerStore } from 'src/room/player/playerStore';
//import hub from 'src/room/plugins/hub';
import { useSettingsStore } from 'src/room/settings/settingsStore';
import { useUsersStore } from 'src/room/users/usersStore';
import { useLocalStore } from 'src/stores/localStore';
import signalHelper from "src/room/plugins/signalHelper.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";

const videoPlayer = {
  isActive: false,
  isLoad: false,
  ytIsLoad: false,
  url: '',
  player: {} as any,
  SetVideoPlayerDto(m: VideoPlayerDto) {
    // this.GetVideoPlayerDto(m)
    const playerStore = usePlayerStore();
    playerStore.model = m;
    playerStore.tmpUrl = m.url;
    panelManager.setPlayerPanel();
    //(async () => await this.start(true))();
    //usePanelStore().activePanel=ActivePanelType.Player
    setTimeout(async () => {
      await this.start(true)
    }, 500)
  },

  GetFirstVideoPlayerDto(m: VideoPlayerDto) {
    if (!m) return;
    const playerStore = usePlayerStore();

   // if (usePanelStore().activePanel == PanelType.Player) this.SetVideoPlayerDto(m);
    if (useLayoutMStore().mainPod.type== 'player' ) this.SetVideoPlayerDto(m);
    else playerStore.model = m;
    playerStore.tmpUrl = m.url;
  },

  start: async function (force: boolean) {
    console.log('player start');
    const playerStore = usePlayerStore();
    console.log(playerStore.model);
    if (!this.isLoad) {
      const videocssUrl = '/player/video-js.min.css';

      await load_script_promise('/player/video.min.js').then(function (script) {
        videoPlayer.isLoad = true;
        document.getElementsByTagName('head')[0].insertAdjacentHTML('beforeend', '<link rel="stylesheet" href=\'' + videocssUrl + "' />");
      });
    }
    if (playerStore.model.url.includes('youtube.com') && !videoPlayer.ytIsLoad) {
      await load_script_promise('/player/youtube.min.js').then(function (script) {
        videoPlayer.ytIsLoad = true;
        console.log('youtube js load');
      });
    }
    const videoOptions = {
      autoplay: true,
      controls: true,
      sources: [
        {
          src: playerStore.model.url,
          type: '',
        },
      ],
    };
    if (playerStore.model.url.includes('youtube.com')) videoOptions.sources[0].type = 'video/youtube';
    //await sleep(1000)
    console.log(videoOptions);
    this.dispose();
    this.createElement();
    // @ts-ignore
    this.player = videojs('my-video');
    if (playerStore.model.url.includes('youtube.com')) {
      playerStore.type = 'video/youtube';
      this.player.src({ src: playerStore.model.url, type: 'video/youtube' });
    } else {
      playerStore.type = 'video/youtube';
      this.player.src({ src: playerStore.model.url, type: '' });
    }

    if (playerStore.model.mode == 'play') {
      try {
        this.player.play();
      } catch (e) {
        console.log(e);
      }
    }
    if (playerStore.model.time != '0') {
      try {
        this.player.currentTime(playerStore.model.time);
      } catch (e) {
        console.log(e);
      }
    }
    this.isActive = true;
    this.setEvent();
  },

  publishBtnClick() {
    const t = useLocalStore().get;
    const playerStore = usePlayerStore();
    playerStore.errMessage = '';
    const url = playerStore.tmpUrl;
    if (url == '') return;
    if (url.startsWith('http:')) {
      playerStore.errMessage = t('playerHttpsErrMessage');
      return;
    }
    // if(url.includes("youtube.com"))
    // url=url.replace('watch?v=','embed/')
    const me = useUsersStore().me;
    const c ={
      url: url,
      adminId: me.id,
      adminName: me.name,
      status: '',
      mode: 'stop',
      time: '0',
      following: playerStore.tmpFollowing,
    } as VideoPlayerDto

    signalHelper.sendMessage("VideoPlayerDto" , c)
    // const resp = {
    //   message: {
    //     case: 'VideoPlayerDto',
    //     value: {
    //       url: url,
    //       adminId: me.id,
    //       adminName: me.name,
    //       status: '',
    //       mode: 'stop',
    //       time: '0',
    //       following: playerStore.tmpFollowing,
    //     } as VideoPlayerDto,
    //   },
    // } as MessageRequest
    // hub.send(resp);
    useSettingsStore().rDrawer = false;
  },

  GetVideoPlayerStatus(m: VideoPlayerStatus) {
    if (!m) return;
    if (!this.isActive) return;
    console.log(m);
    const me = useUsersStore().me;
    if (me.id == m.adminid) {
      console.log('me');
      return;
    }
    this.setTime(m.time);
    switch (m.mode) {
      case 'play':
        this.play(m.time);
        break;
      case 'pause':
        this.pause();
        break;
      case 'seeking':
        //  vPlayer.seeking(data);
        break;
      default:
        return;
    }
  },

  setEvent: function () {
    this.player.on('play', function (e: any) {
      videoPlayer.sendEvent('play', 'event');
    });
    this.player.on('pause', function (e: any) {
      videoPlayer.sendEvent('pause', 'event');
    });
    this.player.on('seeking', function (e: any) {
      videoPlayer.sendEvent('seeking', 'event');
    });
    this.player.on('seeked', function () {});
  },

  sendEvent: function (mode: string, action: string) {
    const playerStore = usePlayerStore();
    const time = videoPlayer.player.currentTime();
    const me = useUsersStore().me;
    if (!playerStore.model.following) {
      return;
    }
    if (me.id != playerStore.model.adminId) {
      return;
    }
    const  c =  {
      mode: mode,
      time: String(time),
      action: action,
    } as VideoPlayerStatus
    signalHelper.sendMessage("VideoPlayerStatus" , c)
    // const resp = {
    //   message: {
    //     case: 'VideoPlayerStatus',
    //     value: {
    //       mode: mode,
    //       time: String(time),
    //       action: action,
    //     } as VideoPlayerStatus,
    //   },
    // } as MessageRequest;
    // hub.send(resp);
  },
  setTime: function (time: string) {
    const t = videoPlayer.player.currentTime();

    const v = Math.abs(Number(time) - t);
    if (v < 20) return;
    else {
      try {
        this.player.currentTime(time);
      } catch (e) {
        console.log(e);
      }

      //this.player.pause()
    }
  },

  play: function (time: string) {
    try {
      this.player.play();
    } catch (e) {
      console.log(e);
    }
    // this.player.currentTime(time);
    //this.player.play();
  },
  pause: function () {
    try {
      this.player.pause();
    } catch (e) {
      console.log(e);
    }
  },

  createElement() {
    const video = document.createElement('video');
    video.className = 'video-js';
    video.style.width = '100%';
    video.style.height = '100%';
    video.id = 'my-video';
    video.controls = true;
    // @ts-ignore
    video.fluid = true;

    const playerBox = document.getElementById('playerBox') as HTMLElement;
    if (!playerBox) return;
    playerBox.appendChild(video);
  },
  dispose() {
    this.isActive = false;
    try {
      this.player.dispose();
    } catch {}
  },
};

async function load_script_promise(url: string) {
  //await sleep(3000)
  return new Promise(function (resolve, reject) {
    const head = document.getElementsByTagName('head')[0];
    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.addEventListener('load', function () {
      // @ts-ignore
      // this.removeEventListener('load', arguments.callee)
      resolve(script);
    });
    script.src = url;
    head.appendChild(script);
  });
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export default videoPlayer;
