import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Attendee, AttendeeStatus, HandState, Role } from './types'
import { realtime } from './services/realtime'
import { attendeeFromPb, handToPb, roleToPb, statusToPb } from './services/mappers'
import {
  AddAttendeeRequestSchema,
  EmptySchema,
  RemoveAttendeeRequestSchema,
  RenameRequestSchema,
  SetHandRequestSchema,
  SetRoleRequestSchema,
  SetStatusRequestSchema,
  ToggleMediaRequestSchema
} from './gen/meetpods/v1/rpc_pb'
import type { Attendee as PbAttendee } from './gen/meetpods/v1/models_pb'
import type { Event } from './gen/meetpods/v1/events_pb'
import { minutesAgo } from './utils'
/**
 * Attendees pod store — server-backed via Centrifuge RPC + events.
 */
export const useAttendeesStore = defineStore(
  'pod-attendees',
  () => {
    const attendees = ref<Attendee[]>([])
    const selfId = ref('')
    const search = ref('')
    const filterRole = ref<Role | 'all'>('all')
      const self =ref<Attendee>({
          id: 'SELF_ID',
          name: 'You',
          role: 'host',
          status: 'active',
          hand: 'none',
          micOn: true,
          camOn: false,
          avatarColor: '#4f46e5',
          joinedAt: minutesAgo(32),
          isSelf: true
      } as Attendee)
    // ---------- Getters ----------
    //const self = computed(() => attendees.value.find((a) => a.id === selfId.value))

    const filtered = computed(() => {
      const q = search.value.trim().toLowerCase()
      return attendees.value.filter((a) => {
        if (filterRole.value !== 'all' && a.role !== filterRole.value) return false
        if (q && !a.name.toLowerCase().includes(q)) return false
        return true
      })
    })

    const byRole = computed(() => ({
      host: filtered.value.filter((a) => a.role === 'host'),
      presenter: filtered.value.filter((a) => a.role === 'presenter'),
      participant: filtered.value.filter((a) => a.role === 'participant')
    }))

    const count = computed(() => attendees.value.length)
    const activeCount = computed(() => attendees.value.filter((a) => a.status === 'active').length)
    const raisedHands = computed(() => attendees.value.filter((a) => a.hand === 'raised'))
    const nameOf = (id: string) => attendees.value.find((a) => a.id === id)?.name ?? 'Unknown'
    const find = (id: string) => attendees.value.find((a) => a.id === id)

    // ---------- Server sync ----------
    function hydrate(list: PbAttendee[], me: string) {
      selfId.value = me
      attendees.value = list.map((a) => attendeeFromPb(a, me))
    }

    function upsert(a: PbAttendee) {
      const next = attendeeFromPb(a, selfId.value)
      const i = attendees.value.findIndex((x) => x.id === next.id)
      if (i >= 0) attendees.value[i] = next
      else attendees.value.push(next)
    }

    function applyEvent(ev: Event, me: string) {
      if (me) selfId.value = me
      switch (ev.payload.case) {
        case 'attendeeUpserted':
          upsert(ev.payload.value)
          break
        case 'attendeeRemoved':
          attendees.value = attendees.value.filter((a) => a.id !== ev.payload.value!.id)
          break
        case 'handsCleared':
          attendees.value.forEach((a) => (a.hand = 'none'))
          break
        case 'allMuted':
          attendees.value.forEach((a) => {
            if (a.role === 'participant') a.micOn = false
          })
          break
      }
    }

    // ---------- Actions (RPC) ----------
    const setRole = (id: string, role: Role) =>
      realtime.rpc('attendees.setRole', SetRoleRequestSchema, { attendeeId: id, role: roleToPb[role] })

    const setStatus = (id: string, status: AttendeeStatus) =>
      realtime.rpc('attendees.setStatus', SetStatusRequestSchema, { attendeeId: id, status: statusToPb[status] })

    /** Toggles: sending the current hand state lowers it (server semantics). */
    const setHand = (id: string, hand: HandState) =>
      realtime.rpc('attendees.setHand', SetHandRequestSchema, { attendeeId: id, hand: handToPb[hand] })

    const clearHand = (id: string) => {
      const a = find(id)
      return a && a.hand !== 'none' ? setHand(id, a.hand) : Promise.resolve()
    }

    const clearAllHands = () => realtime.rpc('attendees.clearHands', EmptySchema, {})
    const toggleMic = (id: string) => realtime.rpc('attendees.toggleMedia', ToggleMediaRequestSchema, { attendeeId: id, mic: true })
    const toggleCam = (id: string) => realtime.rpc('attendees.toggleMedia', ToggleMediaRequestSchema, { attendeeId: id, cam: true })
    const muteAll = () => realtime.rpc('attendees.muteAll', EmptySchema, {})
    const remove = (id: string) => realtime.rpc('attendees.remove', RemoveAttendeeRequestSchema, { attendeeId: id })
    const add = (name: string, role: Role = 'participant') =>
      realtime.rpc('attendees.add', AddAttendeeRequestSchema, { name, role: roleToPb[role] })
    const renameSelf = (name: string) => realtime.rpc('attendees.rename', RenameRequestSchema, { name })

    function reset() {
      search.value = ''
      filterRole.value = 'all'
    }

    return {
      attendees,
      selfId,
      search,
      filterRole,
      self,
      filtered,
      byRole,
      count,
      activeCount,
      raisedHands,
      nameOf,
      find,
      hydrate,
      applyEvent,
      setRole,
      setStatus,
      setHand,
      clearHand,
      clearAllHands,
      toggleMic,
      toggleCam,
      muteAll,
      remove,
      add,
      renameSelf,
      reset
    }
  },
  { persist: true, persistPaths: ['filterRole'] }
)
