import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  ScreenRecorder,
  isMp4Supported,
  isRecordingSupported,
  type RecorderContainer,
  type RecorderResult
} from './recorderService.ts'
//import { useRoomStore } from './room'
import {useSettingsStore} from "@/room/settings/settingsStore.ts";

export type RecorderState = 'idle' | 'starting' | 'recording' | 'paused' | 'stopping'

export interface Recording {
  id: string
  name: string
  url: string
  blob: Blob
  container: RecorderContainer
  mimeType: string
  durationMs: number
  sizeBytes: number
  createdAt: number

}

/**
 * Recorder store — client-side screen/tab recording (MediaRecorder → MP4).
 * The resulting files stay in the browser (object URLs); nothing is uploaded.
 */
export const useRecorderStore = defineStore(
  'recorder',
  () => {
    const isRecording = ref(false)
    const state = ref<RecorderState>('idle')
    const error = ref<string | null>(null)
    const startedAt = ref(0)
    const pausedTotal = ref(0)
    const pausedAt = ref(0)
    const recordings = ref<Recording[]>([])

    // preferences (persisted)
    const includeMic = ref(false)
    const includeSystemAudio = ref(true)
    /** Also flip the room's shared REC indicator (host/presenter only). */
    const announceToRoom = ref(false)

    const supported = isRecordingSupported()
    const mp4Supported = isMp4Supported()

    const recorder = new ScreenRecorder()
    recorder.onExternalStop = () => void stop()

    const isActive = computed(() => state.value === 'recording' || state.value === 'paused')
    const latest = computed(() => recordings.value[0] ?? null)

    // ---------- Actions ----------
    async function start() {
      if (isActive.value || state.value === 'starting') return
      error.value = null
      state.value = 'starting'
      try {
        await recorder.start({ includeMic: includeMic.value, includeSystemAudio: includeSystemAudio.value })
        startedAt.value = Date.now()
        pausedTotal.value = 0
        state.value = 'recording'
        await announce(true)
      } catch (e) {
        state.value = 'idle'
        const msg = (e as Error).message
        // User dismissed the picker → not an error worth shouting about
        error.value = /NotAllowed|Permission|denied|cancel/i.test(msg) ? null : msg
        throw e
      }
    }

    function pause() {
      if (state.value !== 'recording') return
      recorder.pause()
      pausedAt.value = Date.now()
      state.value = 'paused'
    }

    function resume() {
      if (state.value !== 'paused') return
      recorder.resume()
      pausedTotal.value += Date.now() - pausedAt.value
      state.value = 'recording'
    }

    async function stop(): Promise<Recording | null> {
      if (!isActive.value) return null
      state.value = 'stopping'
      try {
        const result = await recorder.stop()
        const rec = toRecording(result)
        recordings.value.unshift(rec)
        return rec
      } catch (e) {
        error.value = (e as Error).message
        return null
      } finally {
        state.value = 'idle'
        await announce(false)
      }
    }

    function cancel() {
      recorder.cancel()
      state.value = 'idle'
      void announce(false)
    }

    function download(rec: Recording) {
      const a = document.createElement('a')
      a.href = rec.url
      a.download = rec.name
      a.click()
    }

    function remove(id: string) {
      const rec = recordings.value.find((r) => r.id === id)
      if (rec) URL.revokeObjectURL(rec.url)
      recordings.value = recordings.value.filter((r) => r.id !== id)
    }

    function clear() {
      recordings.value.forEach((r) => URL.revokeObjectURL(r.url))
      recordings.value = []
    }

    // ---------- helpers ----------
    function toRecording(r: RecorderResult): Recording {
        const setStore = useSettingsStore()
      //const room = useRoomStore()
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
      const base = (setStore.meetName || 'persianmeet').replace(/[^\w\-]+/g, '_')
      return {
        id: `rec_${Date.now().toString(36)}`,
        name: `${base}_${stamp}.${r.container}`,
        url: URL.createObjectURL(r.blob),
        blob: r.blob,
        container: r.container,
        mimeType: r.mimeType,
        durationMs: r.durationMs,
        sizeBytes: r.sizeBytes,
        createdAt: Date.now()
      }
    }

    async function announce(on: boolean) {
     //  if (!announceToRoom.value) return
     // // const room = useRoomStore()
     //  if (isRecording.value === on) return
     //  try {
     //    await room.toggleRecording()
     //  } catch {
     //    /* non-fatal: local recording still works */
     //  }
    }

    /** Elapsed recording time excluding pauses (ms). */
    function elapsed(now = Date.now()) {
      if (!isActive.value) return 0
      const pausedExtra = state.value === 'paused' ? now - pausedAt.value : 0
      return now - startedAt.value - pausedTotal.value - pausedExtra
    }

    return {
        isRecording,
      state,
      error,
      startedAt,
      recordings,
      includeMic,
      includeSystemAudio,
      announceToRoom,
      supported,
      mp4Supported,
      isActive,
      latest,
      start,
      pause,
      resume,
      stop,
      cancel,
      download,
      remove,
      clear,
      elapsed
    }
  },
  { persist: true, persistPaths: ['includeMic', 'includeSystemAudio', 'announceToRoom'] }
)
