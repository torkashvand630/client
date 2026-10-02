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
      // setTimeout(async ()=>{
      //  const x  =  await this.sendAsync2(messQ2)
      //     console.log(x)
      //
      // },0)
      // return true
  },
    async sendMessageAsync(m_case: string , value : any ) : Promise<boolean|undefined>{
        const messQ2 : MessageRequest = create(MessageRequestSchema , {
            message:{
                value : value,
                //@ts-ignore
                case:   m_case ,
            }
        })
        return  await this.sendAsync(messQ2)


    },
    async sendAsync2(m: MessageRequest):Promise<boolean|undefined> {
        activity.set()
        const msg = toBinary(MessageRequestSchema, m);
        if (this.centrifuge.state == 'connected'){
            if (msg && this.sub) {
                // @ts-ignore
                this.sub.publish(msg).then(
                    function(res :any) {
                        //console.log('res: ' , res);
                        return true;
                    },
                    function(err: any) {

                        console.log('res error: ' , err);
                        return false;
                    }
                );

            }
            else return false;
        }
        else return false;

    },
    async sendAsync(m: MessageRequest): Promise<boolean|undefined> {
        activity.set()
      //  console.log("Sending..." ,m)
        const msg = toBinary(MessageRequestSchema, m);

        if (this.centrifuge.state == 'connected') {
            if (msg && this.sub) {
                // @ts-ignore
                const res = await this.sub.publish(msg);
               // console.log('sendAsync' , res);
                if(res.code){
                    console.error(res);
                    return false;
                }
                return true;

            }else return false
        }else  return false;
    },

  send(m: MessageRequest):boolean  {
    activity.set()
    const msg = toBinary(MessageRequestSchema, m);
    if (this.centrifuge.state == 'connected'){
      if (msg && this.sub) {
        // @ts-ignore
        this.sub.publish(msg).then(
            function(res :any) {
                //console.log('res: ' , res);
                return true;
            },
            function(err: any) {

                console.log('res error: ' , err);
                return false;
            }
        );
        return true;
      }
      else return false;
    }
    else return false;

  },

};
export default signalHelper;
