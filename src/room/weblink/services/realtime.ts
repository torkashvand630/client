/**
 * Realtime transport: centrifuge-js (protobuf protocol) + @bufbuild/protobuf.
 *
 *  - joinRoom()  -> POST /api/join (protobuf) -> connection token
 *  - connect()   -> WebSocket to Centrifuge; server auto-subscribes us to
 *                   "room:<id>" and streams protobuf `Event`s
 *  - rpc()       -> typed request/response over the same socket
 *
 * Every pod store calls `rpc()` for writes and listens to `onEvent` for
 * realtime updates (see src/stores/*.ts).
 */
import {  type PublicationContext, type State } from 'centrifuge'
import { Centrifuge } from 'centrifuge/build/protobuf';
import { create, fromBinary, toBinary, type DescMessage, type MessageInitShape, type MessageShape } from '@bufbuild/protobuf'
import { EventSchema, type Event } from '../gen/meetpods/v1/events_pb'
import { EmptySchema, JoinRequestSchema, JoinResponseSchema, type JoinResponse } from '../gen/meetpods/v1/rpc_pb'

export type ConnectionState = 'disconnected' | 'connecting' | 'connected'

type EventListener = (ev: Event) => void
type StateListener = (state: ConnectionState, reason?: string) => void

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? ''
const WS_URL =
  (import.meta.env.VITE_WS_URL as string | undefined) ||
  `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/connection/websocket`

class RealtimeClient {
  private centrifuge: Centrifuge | null = null
  private eventListeners = new Set<EventListener>()
  private stateListeners = new Set<StateListener>()
  private _state: ConnectionState = 'disconnected'

  session: JoinResponse | null = null

  get state() {
    return this._state
  }

  // ---------- Session ----------

  async joinRoom(displayName: string, roomCode = ''): Promise<JoinResponse> {
    const body = toBinary(JoinRequestSchema, create(JoinRequestSchema, { displayName, roomCode }))
    const res = await fetch(`${API_URL}/api/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-protobuf' },
      body,
      credentials: 'include'
    })
    console.log(res)
    if (!res.ok) {
      throw new Error(`Join failed: ${res.status} ${await res.text()}`)
    }
    this.session = fromBinary(JoinResponseSchema, new Uint8Array(await res.arrayBuffer()))
    return this.session
  }

  // ---------- Connection ----------

  connect(): Promise<void> {
    if (!this.session) throw new Error('joinRoom() first')
    if (this.centrifuge) this.disconnect()

    const c = new Centrifuge(`${WS_URL}`, {
      token: this.session.token,
      protocol: 'protobuf',
      // Auto-reconnect with backoff is built in; recovery is enabled server-side.
      minReconnectDelay: 500,
      maxReconnectDelay: 10_000
    })

    c.on('connecting', (ctx) => this.setState('connecting', ctx.reason))
    c.on('connected', () => this.setState('connected'))
    c.on('disconnected', (ctx) => this.setState('disconnected', ctx.reason))
    c.on('error', (ctx) => console.warn('[realtime] error', ctx.error))

    // Server-side subscriptions surface on the client itself.
    c.on('publication', (ctx: PublicationContext) => this.handlePublication(ctx))

    this.centrifuge = c

    return new Promise<void>((resolve, reject) => {
      const onConnected = () => {
        cleanup()
        resolve()
      }
      const onDisconnected = (ctx: { code: number; reason: string }) => {
        // Codes 3500..3999 / 4500..4999 mean "won't reconnect" (e.g. invalid token)
        if (ctx.code >= 3500) {
          cleanup()
          reject(new Error(ctx.reason))
        }
      }
      const cleanup = () => {
        c.removeListener('connected', onConnected)
        c.removeListener('disconnected', onDisconnected)
      }
      c.on('connected', onConnected)
      c.on('disconnected', onDisconnected)
      c.connect()
    })
  }

  disconnect() {
    this.centrifuge?.disconnect()
    this.centrifuge?.removeAllListeners()
    this.centrifuge = null
    this.setState('disconnected', 'client')
  }

  // ---------- RPC ----------

  /**
   * Typed RPC: encode `req` with `reqSchema`, call `method`, decode response
   * with `resSchema` (defaults to Empty).
   */
  async rpc<Req extends DescMessage, Res extends DescMessage = typeof EmptySchema>(
    method: string,
    reqSchema: Req,
    req: MessageInitShape<Req>,
    resSchema?: Res
  ): Promise<MessageShape<Res>> {
    if (!this.centrifuge) throw new Error('Not connected')
    const data = toBinary(reqSchema, create(reqSchema, req))
    const result = await this.centrifuge.rpc(method, data)
    const schema = (resSchema ?? EmptySchema) as Res
    return fromBinary(schema, toBytes(result.data))
  }

  // ---------- Listeners ----------

  onEvent(fn: EventListener) {
    this.eventListeners.add(fn)
    return () => this.eventListeners.delete(fn)
  }

  onState(fn: StateListener) {
    this.stateListeners.add(fn)
    return () => this.stateListeners.delete(fn)
  }

  // ---------- internals ----------

  private handlePublication(ctx: PublicationContext) {
    try {
      const ev = fromBinary(EventSchema, toBytes(ctx.data))
      this.eventListeners.forEach((fn) => fn(ev))
    } catch (err) {
      console.warn('[realtime] failed to decode publication', err)
    }
  }

  private setState(s: ConnectionState, reason?: string) {
    if (this._state === s) return
    this._state = s
    this.stateListeners.forEach((fn) => fn(s, reason))
  }
}

function toBytes(data: unknown): Uint8Array {
  if (data instanceof Uint8Array) return data
  if (data instanceof ArrayBuffer) return new Uint8Array(data)
  if (Array.isArray(data)) return Uint8Array.from(data as number[])
  return new Uint8Array()
}

export type { State as CentrifugeState }
export const realtime = new RealtimeClient()
