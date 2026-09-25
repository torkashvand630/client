import type { SyncMessage } from '@/room/simpleWb/types'
import { BaseTransport, type TransportState } from './transport'
import signalHelper from "@/room/plugins/signalHelper.ts";
import {type MessageRequest, MessageRequestSchema} from "@/model/messaging_pb.ts";
import {create} from "@bufbuild/protobuf";
import {type SimpleWbMessage, SimpleWbMessageSchema, simpleWbMessageType} from "@/model/model_pb.ts";
import {useSimpleWbStore} from "@/room/simpleWb/simpleWbStore.ts";

const CHANNEL_NAME = 'collab-whiteboard-v1'

/**
 * Same-origin transport built on BroadcastChannel.
 *
 * This is the offline/no-server path: it syncs tabs in one browser with no
 * backend at all. Kept as a first-class transport rather than deleted once the
 * Go server existed, because it is the fallback when the server is unreachable —
 * the board keeps working, just without remote peers.
 *
 * Degrades to a no-op when BroadcastChannel is unavailable, so a single tab in an
 * old browser still draws normally.
 */
export class SyncChannel extends BaseTransport {
  readonly supported: boolean
  private channel: BroadcastChannel | null = null

  constructor(peerId: string) {
    const supported = typeof BroadcastChannel !== 'undefined'
    const initial: TransportState = {
      status: 'local',
      kind: 'broadcast',
      room: '',
      detail: supported
        ? 'Syncing between tabs in this browser'
        : 'This browser cannot sync between tabs'
    }
    super(peerId, initial)

    this.supported = supported
    if (!supported) return

    this.channel = new BroadcastChannel(CHANNEL_NAME)
    this.channel.onmessage = (ev: MessageEvent<SyncMessage>) => this.deliver(ev.data)
  }

  protected send(payload: SyncMessage): void {
    // if(payload.type != 'cursor')
    // console.log(payload)
    if(useSimpleWbStore().getReadOnly) return;
    let jj = JSON.stringify(payload)
    //signalHelper.sendMessage('simpleWb',jj)
    let mess = {
      type: simpleWbMessageType.basic,
      data: jj
    } as SimpleWbMessage
    const messQ2 : MessageRequest = create(MessageRequestSchema , {
      message:{
        value : mess,
        case: 'SimpleWbMessage' ,
      }
    })
   // console.log(messQ2)
    signalHelper.send(messQ2)
  //  console.log(payload)
    if (1) return;
    if (!this.channel) return
    try {
      this.channel.postMessage(payload)
    } catch (err) {
      // Structured-clone failures must never break drawing; log and move on.
      console.warn('[sync] failed to post message', payload.type, err)
    }
  }

  override close(): void {
    if (this.closed) return
    super.close()
    this.channel?.close()
    this.channel = null
  }
}
