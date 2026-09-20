import { Centrifuge } from 'centrifuge/build/protobuf';
import activity from "src/room/plugins/activity.ts";
import appData from "src/plugins/appData.ts";
import {type MessageRequest , MessageRequestSchema} from "src/model/messaging_pb.ts";
import { create, fromBinary, toBinary, toJson , fromJson} from "@bufbuild/protobuf";

const signalHelper = {
  centrifuge:{} as any,
  sub: null,

  getProtobufWebSocket(wsUrl: string, PID: string): Centrifuge {
    const centrifuge = new Centrifuge(wsUrl, {
      token: PID,
    });
    return centrifuge;
  },

  sendMessage(m_case: string , value : any ) : boolean{
    const messQ2 : MessageRequest = create(MessageRequestSchema , {
        message:{
            value : value,
            //@ts-ignore
            case:   m_case ,
        }
    })
   return  this.send(messQ2)
  },

  send(m: MessageRequest):boolean  {
    activity.set()

   // m = create(MessageRequestSchema , m)
    //m.message.value.

    // let msg: any;
    // if (appData.config.socketUseJson) msg = m.toJson();
    // else msg = m.toBinary();
    const msg = toBinary(MessageRequestSchema, m);

    if (this.centrifuge.state == 'connected'){
      if (msg && this.sub) {
        // @ts-ignore
        this.sub.publish(msg).then(
            function(res :any) {
              // drawText("Successfully published to channel");
            },
            function(err: any) {
              //drawText("Publish error: " + JSON.stringify(err));
            }
        );
        return true
      }
      else return false;
    }
    else return false;
    // if (!this.conn || this.conn.readyState !== this.conn.OPEN) {
    //   return
    // }
    // if (appData.appStatus != 3) return
    // const str = JSON.stringify(m)
    //const binaryData = new TextEncoder("utf-8").encode(m);
  },

};
export default signalHelper;
