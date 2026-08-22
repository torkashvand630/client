import {
    LocalAudioTrack,
    LocalTrack,
    LocalVideoTrack,
    RemoteAudioTrack,
    RemoteTrack,
    RemoteVideoTrack,
} from 'livekit-client';

class TmpUser {
    id: string;
    name: string | undefined;
    videoTrack: LocalTrack | RemoteTrack | null = null; // LocalVideoTrack | RemoteVideoTrack | null=null
    videoWidth: number = 10;
    videoHeight: number = 10;
    ratio: number = 0.1;
    audioTrack: RemoteTrack | LocalTrack | null = null; //LocalAudioTrack | RemoteAudioTrack | null=null
    videoElement: HTMLMediaElement | null = null;
    audioElement: HTMLMediaElement | null = null;
    video: MediaStreamTrack | undefined;
    audio: MediaStreamTrack | undefined;
    audioOnly: boolean = false;
    mmm: MediaStream | undefined;
    html: HTMLMediaElement | undefined;
    icon: string;
    color: string;
    ss: string | undefined;
    isLocal: boolean = false;
    raiseHand: boolean = false;
    isMediaFile: boolean = false;
    isPin: boolean = false;
    w: number = 100;
    h: number = 100;
    style: string = 'height:100px';
    hidden: boolean = true;
    reaction: number = 0;
    order: number = 1;
    cssWidth: number = 100;
    cssHeight: number = 100;

    constructor(id: string, name: string | undefined) {
        this.id = id;
        this.name = name;
        this.icon = 'mic';
        this.color = 'red';
    }

    testFF() {
        this.cssWidth = this.w
        this.cssHeight = this.h

        if (!this.videoTrack || this.isMediaFile) return;

        let vrh = this.videoHeight / this.videoWidth;
        //let crw = this.w / this.h;

        vrh = Math.min(vrh, 2.2);
        vrh = Math.max(vrh, 2 / 5);
        // crw = Math.min(crw, 2);
        // crw = Math.max(crw, 2/5);
        let p1 = (vrh * 40) - 40;
         console.log(vrh  , p1)
        p1 = Math.max(0, p1)
        p1 = Math.min(70, p1);
        p1 = 100 - p1

        let p2 = (100 / p1) * this.videoWidth;
        let z = this.h / this.videoHeight;
        p2 = p2 * z
        p2 = Math.min(this.w, p2)
        this.cssWidth = p2 // (p1 / 100) * this.w;
        //console.log(this.cssWidth);


        let vrw = this.videoWidth / this.videoHeight;
        // let crh = this.h / this.w;
        vrw = Math.min(vrw, 2.2);
        vrw = Math.max(vrw, 2 / 5);
        //crh = Math.min(crh, 2);
        //crh = Math.max(crh, 2/5);
        p1 = (vrw * 40) - 40;
        console.log(vrw  , p1)
        p1 = Math.max(0, p1)
        p1 = Math.min(70, p1);
        p1 = 100 - p1

        p2 = (100 / p1) * this.videoHeight;
        z = this.w / this.videoWidth;
        p2 = p2 * z
        p2 = Math.min(this.h, p2)
        this.cssHeight = p2 // (p1 / 100) * this.w;
        // console.log(this.cssHeight);
        // let r = Math.max(rw, rh);
        // let step = 0;
        // if (rh > 1.3) step = 10
        // if (rh > 1.45) step = 20
        // if (rh > 1.6) step = 30
        // if (rh > 1.8) step = 40
        // if (rh > 2) step = 50
        // if (rh > 2.3) step = 60
        // let rr = 100 - step
        // this.cssWidth= (rr/100)* this.w

    }


}

export {TmpUser};
