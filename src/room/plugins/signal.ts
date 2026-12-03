import {Centrifuge, State} from 'centrifuge';
import {useLocalStore} from 'src/stores/localStore';
import signalHelper from 'src/room/plugins/signalHelper.ts';
import hub from 'src/room/plugins/hub';
import appData from 'src/plugins/appData';
import {useJoinStore} from "src/room/join/joinStore.ts";
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import {rtcRoom} from "src/room/webrtc/rtcRoom.ts";
import {joinRoom} from "src/room/join/joinRoom.ts";
import {useChatStore} from "src/room/chat/chatStore.ts";
import {useSimpleWbStore} from "@/room/wb/simpleWbStore.ts";
import {useWhiteboardStore} from "@/room/wb/stores/whiteboard.ts";
//import manager from "src/room/whiteboard/manager.ts";
//import hhh from "zzzzz/blocksuite/helper/hhh.ts";
//import wbBridge from "src/room/wbBridge/wbBridge.ts";


// import { useJoinStore } from 'src/room/join/joinStore';
// import manager from '../professionalWhiteboard/manager.ts';
// import { rtcRoom } from 'src/room/webrtc/rtcRoom.ts';
// import {joinRoom} from 'src/room/join/joinRoom.ts';

let centrifuge: any;


const signal = {
    sub: null,
    firstConnected: false,

    connect(PID: string, meetID: any) {
        joinRoom.playSilenceAudio()
        // console.log('start connecting .............')
        // appData.host='http://localhost:8003'
        // appData.config.socketUseJson=false;
        const regEx = new RegExp('http', 'g');
        let wsUrl = appData.host.replace(regEx, 'ws');
        wsUrl = wsUrl + '/wsroom?PID=' + PID + '&MEETID=' + meetID;
        //  console.log(appData.config.socketUseJson)
        if (appData.config.socketUseJson)
            centrifuge = new Centrifuge(wsUrl, {
                token: PID,
            });
        else centrifuge = signalHelper.getProtobufWebSocket(wsUrl, PID);

        signalHelper.centrifuge = centrifuge;

        // const cc = new Centrifuge(wsUrl, {
        //     token: PID,
        // });
        // const sub2 = cc.newSubscription('meet-' + meetID);
        // setTimeout(async () => {
        //    let r = await sub2.publish(meetID);
        //
        // })

        // console.log(centrifuge)

        centrifuge.on('error', function (c: any) {
            console.error(c);
            try {
                if (c.error.code == 2) {
                }
            } catch {
            }
            console.log(c);
        });

        centrifuge.on('connecting', function (ctx: any) {
            // console.warn(centrifuge.state)
            //{code: 3008, reason: 'slow'}
            if (signal.firstConnected) {

            }
        });

        centrifuge.on('disconnected', function (ctx: any) {
            console.error('Disconnected: ' + ctx);
            signal.onSignalDisconnect()
        });

        centrifuge.on('connected', function (ctx: any) {
            if (signal.firstConnected) {
            } else signal.firstConnected = true;

            useJoinStore().connectionState.wsConnected = true;
        });


        centrifuge.on('state', function (ctx: any) {
            //console.error(ctx);
            console.log('ws state changed from', ctx.oldState, 'to', ctx.newState);
            if (ctx.oldState == 'connected' && ctx.newState == 'connecting') {
                signal.onSignalDisconnect()
            }
        });

        centrifuge.on('message', function (ctx: any) {
            // drawText('Message: ' + JSON.stringify(ctx.data));
            hub.HandleData(ctx);
        });

        centrifuge.on('publication', function (ctx: any) {
            // drawText('Server-side publication from channel ' + ctx.channel + ": " + JSON.stringify(ctx.data));
        });

        centrifuge.on('join', function (ctx: any) {
            //drawText('Server-side join from channel ' + ctx.channel + ': ' + JSON.stringify(ctx.info));
        });

        centrifuge.on('leave', function (ctx: any) {
            //drawText('Server-side leave from channel ' + ctx.channel + ': ' + JSON.stringify(ctx.info));
        });

        centrifuge.on('subscribing', function (ctx: any) {
            //drawText('Subscribing on server-side channel ' + ctx.channel);
        });

        centrifuge.on('unsubscribed', function (ctx: any) {
            //drawText('Unsubscribe from server-side channel ' + ctx.channel);
        });

        centrifuge.on('subscribed', function (ctx: any) {
            //drawText('Subscribe to server-side channel ' + ctx.channel + ': ' + JSON.stringify(ctx));
        });
        const sub = centrifuge.newSubscription('meet-' + meetID);
        sub.subscribe();
        centrifuge.connect();

        sub.on('publication', signal.handlePublication).on('subscribed', signal.handleSubscribed);

        // @ts-ignore
        signal.sub = sub;
       // wbBridge.sub = sub;
        signalHelper.sub = sub;
    },

    handleSubscribed(ctx: any) {
        //drawText('Subscribing on channel ' + ctx.channel + ', ' + JSON.stringify(ctx));
    },

    onSignalDisconnect: () => {
        hub.renderMeetData = false;
        useJoinStore().connectionState.wsConnected = false;
        useSimpleWbStore().manualEdit = false;
        useWhiteboardStore().readOnly = true;
        //manager.setReadOnly();
        useChatStore().resetPrivateChanel()
        hub.messageQueue = [];
        rtcRoom.disconnectRoom();
    },

    async send2(m: any): Promise<boolean | undefined> {
        if (centrifuge.state == 'connected') {
            if (m && this.sub) {
                // @ts-ignore
                this.sub.publish(m).then(
                    function (res: any) {
                        console.log(res);
                        return true
                        // drawText("Successfully published to channel");
                    },
                    function (err: any) {
                        console.log(err);
                        return false;
                        //drawText("Publish error: " + JSON.stringify(err));
                    }
                );
            } else return false;
        } else return false;
        // if (!this.conn || this.conn.readyState !== this.conn.OPEN) {
        //   return
        // }
        // if (appData.appStatus != 3) return
        // const str = JSON.stringify(m)
        //const binaryData = new TextEncoder("utf-8").encode(m);
    },
    send_0(m: any): boolean {
        if (centrifuge.state == 'connected') {
            if (m && this.sub) {
                // @ts-ignore
                this.sub.publish(m).then(
                    function (res: any) {
                        // drawText("Successfully published to channel");
                    },
                    function (err: any) {
                        //drawText("Publish error: " + JSON.stringify(err));
                    }
                );
                return true
            } else return false;
        } else return false;
        // if (!this.conn || this.conn.readyState !== this.conn.OPEN) {
        //   return
        // }
        // if (appData.appStatus != 3) return
        // const str = JSON.stringify(m)
        //const binaryData = new TextEncoder("utf-8").encode(m);
    },

    handlePublication(message: any) {
       // console.log('handlePublication',message);
        hub.HandleData(message);

    },

    forceDisconnect: function () {
        console.log('force disconnect');
        if (centrifuge.state == State.Connected) {
            try {
                centrifuge.disconnect();
            } catch (err) {
                console.log(err);
            }
        }
        //rtcRoom.disconnectRoom()
    },
    disconnectError() {
        const t = useLocalStore().get;
        useBasicToast().message.type = 'error';
        useBasicToast().message.value = t('disconnected_server')

    },
    connectionNotify() {
        const t = useLocalStore().get;
        useBasicToast().message.type = 'success';
        useBasicToast().message.value = t('communication_was_established')

    },
};
export default signal;
