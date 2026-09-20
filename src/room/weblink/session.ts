import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { realtime, type ConnectionState } from '@/services/realtime'
import { RoomSnapshotSchema, EmptySchema, type RoomSnapshot } from '@/gen/meetpods/v1/rpc_pb'
import type { Event } from '@/gen/meetpods/v1/events_pb'
import { useRoomStore } from './room'
import { useAttendeesStore } from './attendees'
import { useLinksStore } from './links'
import { useNotesStore } from './notes'
import { usePollStore } from './poll'
import { useQaStore } from './qa'

/**
 * Session store – owns the realtime connection lifecycle.
 *  1. join(name)  → REST /api/join → token
 *  2. connect     → Centrifuge WebSocket (protobuf)
 *  3. snapshot    → RPC "room.snapshot" hydrates every pod store
 *  4. events      → fan out to pod stores (each store has `applyEvent`)
 */
export const useSessionStore = defineStore('session', () => {
  const state = ref<ConnectionState>('disconnected')
  const reason = ref<string | undefined>()
  const selfId = ref<string>('')
  const roomId = ref<string>('')
  const joining = ref(false)
  const error = ref<string | null>(null)
  const lastEventAt = ref<number>(0)

  const connected = computed(() => state.value === 'connected')

  let unsubEvent: (() => void) | null = null
  let unsubState: (() => void) | null = null

  function pods() {
    return {
      room: useRoomStore(),
      attendees: useAttendeesStore(),
      links: useLinksStore(),
      notes: useNotesStore(),
      poll: usePollStore(),
      qa: useQaStore()
    }
  }

  function hydrate(snap: RoomSnapshot) {
    const p = pods()
    if (snap.selfId) selfId.value = snap.selfId
    if (snap.room) p.room.applyRoom(snap.room)
    p.attendees.hydrate(snap.attendees, selfId.value)
    p.links.hydrate(snap.links, snap.room?.broadcastedLinkId ?? '')
    p.notes.hydrate(snap.notes)
    p.poll.hydrate(snap.polls)
    p.qa.hydrate(snap.questions)
  }

  function dispatch(ev: Event) {
    lastEventAt.value = Number(ev.ts)
    if (ev.payload.case === 'snapshot') {
      hydrate(ev.payload.value)
      return
    }
    const p = pods()
    p.room.applyEvent(ev)
    p.attendees.applyEvent(ev, selfId.value)
    p.links.applyEvent(ev)
    p.notes.applyEvent(ev)
    p.poll.applyEvent(ev)
    p.qa.applyEvent(ev)
  }

  async function join(displayName: string) {
    joining.value = true
    error.value = null
    try {
      const session = await realtime.joinRoom(displayName)
      selfId.value = session.attendeeId
      roomId.value = session.roomId

      unsubState?.()
      unsubEvent?.()
      unsubState = realtime.onState((s, r) => {
        state.value = s
        reason.value = r
        // After a reconnect, re-sync the full state (recovery covers most
        // gaps, but a snapshot is cheap and guarantees consistency).
        if (s === 'connected' && lastEventAt.value > 0) void refresh()
      })
      unsubEvent = realtime.onEvent(dispatch)

      await realtime.connect()
      await refresh()
      pods().room.join(displayName)
      return true
    } catch (e) {
      error.value = (e as Error).message
      realtime.disconnect()
      return false
    } finally {
      joining.value = false
    }
  }

  async function refresh() {
    const snap = await realtime.rpc('room.snapshot', EmptySchema, {}, RoomSnapshotSchema)
    hydrate(snap)
    lastEventAt.value = Date.now()
  }

  function leave() {
    unsubState?.()
    unsubEvent?.()
    unsubState = unsubEvent = null
    realtime.disconnect()
    pods().room.leave()
    state.value = 'disconnected'
  }

  return { state, reason, selfId, roomId, joining, error, connected, lastEventAt, join, refresh, leave }
})
