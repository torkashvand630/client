import type { SyncBody, SyncMessage } from '@/room/simpleWb/types'

/** Connection lifecycle, surfaced in the UI so the user knows if peers can see them. */
export type TransportStatus =
  | 'local'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error'

export interface TransportState {
  status: TransportStatus
  /** Which transport is actually carrying traffic right now. */
  kind: 'broadcast' | 'centrifuge'
  /** Room being collaborated on; empty in BroadcastChannel mode. */
  room: string
  /** Human-readable detail for the tooltip — usually the last error. */
  detail: string
}

export type TransportHandler = (msg: SyncMessage) => void
export type TransportStateHandler = (state: TransportState) => void

/**
 * The transport contract the whiteboard engine talks to.
 *
 * `Whiteboard` deliberately knows nothing about *how* messages travel — it posts
 * bodies and receives stamped messages. That indirection is what lets the same
 * 1500-line engine run against a same-origin BroadcastChannel or a remote Go
 * server without a single change to drawing, history or op-application code.
 *
 * Two invariants every implementation must uphold, because the engine relies on
 * both and checks neither:
 *
 *  1. **Never deliver a peer its own messages.** The engine treats every inbound
 *     message as remote and applies it verbatim; echoing local traffic back
 *     would double-apply each edit.
 *  2. **Stamp `peer` and `seq` on outgoing bodies.** Callers pass a `SyncBody`;
 *     identity is the transport's job, so no call site can spoof or forget it.
 */
export interface Transport {
  /** Stable id for this participant, used as the peer identity on the wire. */
  readonly peerId: string
  /** False when no real sync is possible, so the UI can say "local only". */
  readonly supported: boolean
  onMessage(handler: TransportHandler): () => void
  onState(handler: TransportStateHandler): () => void
  post(msg: SyncBody): void
  state(): TransportState
  close(): void

}

/**
 * Shared plumbing: listener sets, sequence numbering and state fan-out.
 *
 * Subclasses implement only the send path and drive `setState`/`deliver`.
 */
export abstract class BaseTransport implements Transport {
  readonly peerId: string
  protected handlers = new Set<TransportHandler>()
  protected stateHandlers = new Set<TransportStateHandler>()
  protected seq = 0
  protected closed = false
  protected current: TransportState

  constructor(peerId: string, initial: TransportState) {
    this.peerId = peerId
    this.current = initial
  }

  abstract get supported(): boolean
  /** Send an already-stamped message. */
  protected abstract send(payload: SyncMessage): void

  onMessage(handler: TransportHandler): () => void {
    this.handlers.add(handler)
    return () => this.handlers.delete(handler)
  }

  onState(handler: TransportStateHandler): () => void {
    this.stateHandlers.add(handler)
    // Emit immediately so a late subscriber isn't stuck showing a stale status
    // until the next transition, which may never come on a healthy connection.
    handler(this.current)
    return () => this.stateHandlers.delete(handler)
  }

  post(msg: SyncBody): void {
    if (this.closed) return
    this.send({ ...msg, peer: this.peerId, seq: ++this.seq })
  }

  state(): TransportState {
    return this.current
  }
  dddd(m:string){
    console.log(m)
  }

  /** Hand an inbound message to the engine, dropping our own echoes. */
  public deliver(msg: SyncMessage): void {
    if (this.closed) return
    if (!msg || typeof msg !== 'object' || msg.peer === this.peerId) return
    for (const handler of this.handlers) handler(msg)
  }

  protected setState(patch: Partial<TransportState>): void {
    const next = { ...this.current, ...patch }
    // Suppress no-op transitions: reconnect storms would otherwise repaint the
    // status indicator many times per second with identical values.
    if (
      next.status === this.current.status &&
      next.kind === this.current.kind &&
      next.room === this.current.room &&
      next.detail === this.current.detail
    ) {
      return
    }
    this.current = next
    for (const handler of this.stateHandlers) handler(next)
  }

  close(): void {
    if (this.closed) return
    this.closed = true
    this.handlers.clear()
    this.stateHandlers.clear()
  }
}
