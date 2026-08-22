import { Centrifuge, type PublicationContext, type Subscription } from 'centrifuge'
import type { SyncMessage } from '@/room/simpleWb/types'
import { BaseTransport, type TransportState } from './transport'

/** What `/api/token` returns. */
interface TokenResponse {
  token: string
  userId: string
  room: string
  channel: string
  expiresAt: number
  wsPath: string
}

export interface CentrifugeTransportOptions {
  /** Base URL of the Go server, e.g. `http://localhost:8080`. */
  serverUrl: string
  /** Room to join. */
  room: string
  /** Overrides the server-assigned peer id; used by tests for determinism. */
  peerId?: string
}

/**
 * Realtime transport backed by the Go server (Centrifuge over WebSocket).
 *
 * ## Connection flow
 *
 * 1. `GET /api/token?room=…` -> short-lived JWT plus a server-assigned peer id.
 * 2. Open a WebSocket with that token.
 * 3. Subscribe to the room channel; the server replies with a state snapshot.
 * 4. Publish and receive whiteboard messages, unchanged from BroadcastChannel mode.
 *
 * ## Identity
 *
 * The peer id comes from the server, not the client. The server rejects any
 * message whose `peer` disagrees with the authenticated connection, so a
 * client-chosen id would be refused — and a server-assigned one is guaranteed
 * unique across browsers, which a locally generated id cannot promise.
 *
 * Because the id must be fetched before it can be used, construction is async:
 * see the static `connect()`.
 */
export class CentrifugeTransport extends BaseTransport {
  readonly supported = true
  private client: Centrifuge
  private sub: Subscription
  private readonly channelName: string
  private readonly serverUrl: string
  /** True once a snapshot has been adopted, to distinguish reconnects. */
  private seenSnapshot = false

  private constructor(
    peerId: string,
    opts: { serverUrl: string; room: string; channel: string; token: string }
  ) {
    const initial: TransportState = {
      status: 'connecting',
      kind: 'centrifuge',
      room: opts.room,
      detail: `Connecting to ${opts.serverUrl}`
    }
    super(peerId, initial)

    this.serverUrl = opts.serverUrl
    this.channelName = opts.channel

    this.client = new Centrifuge(websocketUrl(opts.serverUrl), {
      token: opts.token,
      // Tokens are short-lived by design; this callback silently mints a fresh
      // one so a long drawing session never drops on expiry.
      getToken: async () => {
        const next = await fetchToken(this.serverUrl, opts.room)
        return next.token
      },
      minReconnectDelay: 200,
      maxReconnectDelay: 5000,
      // Long enough to survive a slow tunnel, short enough that a dead
      // connection is noticed while the user is still looking at the board.
      maxServerPingDelay: 15000
    })

    this.bindClientEvents()

    this.sub = this.client.newSubscription(this.channelName, {
      // Ask the server to replay what we missed after a brief drop, so a blip
      // costs a few messages instead of a whole-document resync.
      recoverable: true,
      positioned: true,
      joinLeave: true
    })
    this.bindSubscriptionEvents()

    this.sub.subscribe()
    this.client.connect()
  }

  /**
   * Fetch credentials and open a connection.
   *
   * Rejects if the token endpoint is unreachable, which the caller treats as
   * "fall back to BroadcastChannel" rather than a fatal error.
   */
  static async connect(opts: CentrifugeTransportOptions): Promise<CentrifugeTransport> {
    const serverUrl = opts.serverUrl.replace(/\/+$/, '')
    const info = await fetchToken(serverUrl, opts.room)
    return new CentrifugeTransport(opts.peerId ?? info.userId, {
      serverUrl,
      room: info.room,
      channel: info.channel,
      token: info.token
    })
  }

  private bindClientEvents(): void {
    this.client.on('connected', () => {
      this.setState({ status: 'connected', detail: `Connected to ${this.serverUrl}` })
    })

    this.client.on('connecting', (ctx) => {
      // Distinguish the first attempt from a recovery so the UI can say
      // "Reconnecting" rather than implying a fresh start.
      this.setState({
        status: this.seenSnapshot ? 'reconnecting' : 'connecting',
        detail: ctx.reason ? `Reconnecting: ${ctx.reason}` : 'Reconnecting'
      })
    })

    this.client.on('disconnected', (ctx) => {
      this.setState({ status: 'error', detail: ctx.reason || 'Disconnected' })
    })

    this.client.on('error', (ctx) => {
      // Transport errors are usually transient and the SDK retries on its own,
      // so this is recorded for the tooltip without changing status.
      this.setState({ detail: describeError(ctx.error) })
    })

    // The server pushes room snapshots directly to one client rather than
    // publishing them, so they arrive here rather than on the subscription.
    this.client.on('message', (ctx) => {
      this.deliverServerPayload(ctx.data)
    })
  }

  private bindSubscriptionEvents(): void {
    this.sub.on('publication', (ctx: PublicationContext) => {
      this.deliverServerPayload(ctx.data)
    })

    this.sub.on('subscribed', (ctx) => {
      this.setState({ status: 'connected', detail: `Joined room "${this.current.room}"` })
      // `recovered` means the server replayed the exact ops we missed, so the
      // canvas is already correct and no snapshot follows.
      if (ctx.recovered) this.seenSnapshot = true
    })

    this.sub.on('error', (ctx) => {
      this.setState({ status: 'error', detail: describeError(ctx.error) })
    })

    this.sub.on('unsubscribed', (ctx) => {
      if (this.closed) return
      this.setState({ status: 'reconnecting', detail: ctx.reason || 'Left the room' })
    })
  }

  /**
   * Route a server payload into the engine.
   *
   * Server-authored frames (snapshots, and the `bye` synthesised for a client
   * that vanished) carry `peer: "server"`, which is not this peer's id, so the
   * base class's echo filter passes them through untouched.
   */
  private deliverServerPayload(data: unknown): void {
    if (!data || typeof data !== 'object') return
    const msg = data as SyncMessage
    if (typeof msg.type !== 'string') return
    if (msg.type === 'welcome') this.seenSnapshot = true
    this.deliver(msg)
  }

  protected send(payload: SyncMessage): void {
    // Publish failures are almost always "not connected yet". Dropping them is
    // correct: cursors and live previews are worthless once stale, and document
    // edits are recovered by the snapshot on reconnect. Queuing them would
    // replay a burst of outdated state instead.
    this.sub.publish(payload).catch((err: unknown) => {
      if (this.closed) return
      this.setState({ detail: describeError(err) })
    })
  }

  override close(): void {
    if (this.closed) return
    super.close()
    try {
      this.sub.unsubscribe()
      this.client.disconnect()
    } catch {
      // Teardown races during page unload are expected and harmless.
    }
  }
}

/** Build the WebSocket endpoint from an HTTP base URL. */
function websocketUrl(base: string): string {
  const url = new URL('/connection/websocket', base)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url.toString()
}

/** Fetch a connection token for a room. */
async function fetchToken(serverUrl: string, room: string): Promise<TokenResponse> {
  const url = new URL('/api/token', serverUrl)
  url.searchParams.set('room', room)

  // A hung request would hold up board creation with no way back to the local
  // fallback, so failure is bounded — and bounded tightly, because this runs
  // before the canvas is interactive.
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 4000)
  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    })
    if (!res.ok) {
      throw new Error(`token request failed: ${res.status} ${res.statusText}`)
    }
    const body = (await res.json()) as TokenResponse
    if (!body?.token || !body?.channel || !body?.userId) {
      throw new Error('token response missing fields')
    }
    return body
  } finally {
    window.clearTimeout(timer)
  }
}

/** Normalise the various error shapes the SDK surfaces into one string. */
function describeError(err: unknown): string {
  if (!err) return 'Unknown error'
  if (typeof err === 'string') return err
  if (err instanceof Error) return err.message
  const obj = err as { message?: unknown; code?: unknown }
  if (typeof obj.message === 'string') {
    return obj.code !== undefined ? `${obj.message} (${String(obj.code)})` : obj.message
  }
  return 'Connection error'
}
