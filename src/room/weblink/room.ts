import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { realtime } from './services/realtime'
import { roomFromPb } from './services/mappers'
import { SetRecordingRequestSchema, EmptySchema } from './gen/meetpods/v1/rpc_pb'
import type { Event } from './gen/meetpods/v1/events_pb'
import type { Room as PbRoom } from './gen/meetpods/v1/models_pb'
import { useAttendeesStore } from './attendees'

/**
 * Room-level state: meeting metadata (from server), local user & permissions.
 */
export const useRoomStore = defineStore(
  'room',
  () => {
    const roomName = ref('MeetPods Room')
    const roomCode = ref('')
    const startedAt = ref<number>(Date.now())
    const isRecording = ref(false)
    const joined = ref(true)
    const displayName = ref('')

    const attendees = useAttendeesStore()

    const self = computed(() => attendees.self)
    const isHost = computed(() => self.value?.role === 'host')
    const canModerate = computed(
      () => self.value?.role === 'host' || self.value?.role === 'presenter'
    )

    // ---------- server sync ----------
    function applyRoom(r: PbRoom) {
      const info = roomFromPb(r)
      roomName.value = info.name
      roomCode.value = info.code
      startedAt.value = info.startedAt
      isRecording.value = info.isRecording
    }

    function applyEvent(ev: Event) {
      if (ev.payload.case === 'roomUpdated') applyRoom(ev.payload.value)
    }

    // ---------- actions ----------
    function join(name: string) {
      const trimmed = name.trim()
      if (trimmed) displayName.value = trimmed
      joined.value = true
    }

    function leave() {
      joined.value = false
    }

    async function toggleRecording() {
      await realtime.rpc('room.setRecording', SetRecordingRequestSchema, { recording: !isRecording.value })
    }

    async function resetSampleData() {
      await realtime.rpc('room.reset', EmptySchema, {})
    }

    return {
      roomName,
      roomCode,
      startedAt,
      isRecording,
      joined,
      displayName,
      self,
      isHost,
      canModerate,
      applyRoom,
      applyEvent,
      join,
      leave,
      toggleRecording,
      resetSampleData
    }
  },
  // Only the display name is worth persisting; everything else comes from the server.
  { persist: true, persistPaths: ['displayName'] }
)
