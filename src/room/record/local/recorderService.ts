/**
 * Client-side screen/tab recorder built on MediaRecorder.
 *
 * MP4 is requested first (Chrome 126+, Edge, Safari 18+ support
 * `video/mp4` in MediaRecorder). If the browser can only encode WebM we fall
 * back to it so recording still works, and report the actual container used.
 *
 * Audio: the captured display/tab audio (if the user shares it) is mixed with
 * the microphone through a small Web Audio graph so both end up in one track.
 */

export type RecorderContainer = 'mp4' | 'webm'

export interface RecorderOptions {
  includeMic: boolean
  includeSystemAudio: boolean
  /** Video bitrate in bits/s (default 4 Mbps) */
  videoBitsPerSecond?: number
  /** Timeslice for dataavailable in ms (default 1000) */
  timeslice?: number
}

export interface RecorderResult {
  blob: Blob
  mimeType: string
  container: RecorderContainer
  durationMs: number
  sizeBytes: number
}

/** MIME candidates in order of preference. */
const MP4_CANDIDATES = [
  'video/mp4;codecs="avc1.42E01E,mp4a.40.2"',
  'video/mp4;codecs="avc1,mp4a.40.2"',
  'video/mp4;codecs=avc1',
  'video/mp4;codecs=h264',
  'video/mp4'
]
const WEBM_CANDIDATES = [
  'video/webm;codecs="vp9,opus"',
  'video/webm;codecs="vp8,opus"',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm'
]

export function isRecordingSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    !!navigator.mediaDevices?.getDisplayMedia
  )
}

/** Returns the best supported MIME type, preferring MP4. */
export function pickMimeType(): { mimeType: string; container: RecorderContainer } | null {
  if (typeof MediaRecorder === 'undefined') return null
  for (const m of MP4_CANDIDATES) if (MediaRecorder.isTypeSupported(m)) return { mimeType: m, container: 'mp4' }
  for (const m of WEBM_CANDIDATES) if (MediaRecorder.isTypeSupported(m)) return { mimeType: m, container: 'webm' }
  return null
}

export function isMp4Supported(): boolean {
  return pickMimeType()?.container === 'mp4'
}

export class ScreenRecorder {
  private recorder: MediaRecorder | null = null
  private chunks: Blob[] = []
  private displayStream: MediaStream | null = null
  private micStream: MediaStream | null = null
  private audioCtx: AudioContext | null = null
  private startedAt = 0
  private stopResolve: ((r: RecorderResult) => void) | null = null
  private stopReject: ((e: Error) => void) | null = null

  mimeType = ''
  container: RecorderContainer = 'mp4'

  /** Fired when the user ends the share from the browser's own UI. */
  onExternalStop: (() => void) | null = null

  get active() {
    return this.recorder?.state === 'recording' || this.recorder?.state === 'paused'
  }
  get paused() {
    return this.recorder?.state === 'paused'
  }

  async start(opts: RecorderOptions): Promise<void> {
    if (!isRecordingSupported()) throw new Error('Screen recording is not supported in this browser')
    const pick = pickMimeType()
    if (!pick) throw new Error('No supported video encoder found')
    this.mimeType = pick.mimeType
    this.container = pick.container

    // 1. Display capture (tab / window / screen)
    this.displayStream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { ideal: 20 }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: true , // opts.includeSystemAudio,
      preferCurrentTab : true,
      systemAudio: "include"
      //displaySurface: "browser", selfBrowserSurface: "include" , preferCurrentTab : true
    })

    // 2. Optional microphone
    // if (opts.includeMic) {
    //   try {
    //     this.micStream = await navigator.mediaDevices.getUserMedia({
    //       audio: { echoCancellation: true, noiseSuppression: true }
    //     })
    //   } catch {
    //     // Mic denied — continue with display audio only
    //     this.micStream = null
    //   }
    // }

    // 3. Mix audio tracks into one
    // const tracks: MediaStreamTrack[] = [...this.displayStream.getVideoTracks()]
    // const mixed = this.mixAudio([this.displayStream, this.micStream].filter(Boolean) as MediaStream[])
    // if (mixed) tracks.push(mixed)
    // const composite = new MediaStream(tracks)

    // 4. Recorder
    this.chunks = []
    this.recorder = new MediaRecorder(this.displayStream, {
      mimeType: this.mimeType,
      videoBitsPerSecond: opts.videoBitsPerSecond ?? 4_000_000
    })
    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data)
    }
    this.recorder.onstop = () => this.finalize()
    this.recorder.onerror = (e) => {
      this.stopReject?.(new Error((e as ErrorEvent).message || 'Recording error'))
      this.cleanup()
    }

    // User clicked "Stop sharing" in the browser chrome
    this.displayStream.getVideoTracks()[0]?.addEventListener('ended', () => {
      if (this.active) {
        this.onExternalStop?.()
      }
    })

    this.startedAt = Date.now()
    this.recorder.start(opts.timeslice ?? 1000)
  }

  pause() {
    if (this.recorder?.state === 'recording') this.recorder.pause()
  }

  resume() {
    if (this.recorder?.state === 'paused') this.recorder.resume()
  }

  /** Stops recording and resolves with the final file blob. */
  stop(): Promise<RecorderResult> {
    return new Promise((resolve, reject) => {
      if (!this.recorder || this.recorder.state === 'inactive') {
        reject(new Error('Not recording'))
        return
      }
      this.stopResolve = resolve
      this.stopReject = reject
      this.recorder.stop()
    })
  }

  /** Abort without producing a file. */
  cancel() {
    this.stopResolve = null
    this.stopReject = null
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.onstop = null
      this.recorder.stop()
    }
    this.cleanup()
  }

  // ---------- internals ----------

  private mixAudio(streams: MediaStream[]): MediaStreamTrack | null {
    const withAudio = streams.filter((s) => s.getAudioTracks().length > 0)
    if (withAudio.length === 0) return null
    if (withAudio.length === 1) return withAudio[0]!.getAudioTracks()[0]!

    this.audioCtx = new AudioContext()
    const dest = this.audioCtx.createMediaStreamDestination()
    for (const s of withAudio) {
      this.audioCtx.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(dest)
    }
    return dest.stream.getAudioTracks()[0]!
  }

  private finalize() {
    const durationMs = Date.now() - this.startedAt
    // Use the bare container type for the Blob so the browser treats it as a plain file.
    const type = this.container === 'mp4' ? 'video/mp4' : 'video/webm'
    const blob = new Blob(this.chunks, { type })
    const result: RecorderResult = {
      blob,
      mimeType: this.mimeType,
      container: this.container,
      durationMs,
      sizeBytes: blob.size
    }
    this.cleanup()
    this.stopResolve?.(result)
    this.stopResolve = null
    this.stopReject = null
  }

  private cleanup() {
    this.displayStream?.getTracks().forEach((t) => t.stop())
    this.micStream?.getTracks().forEach((t) => t.stop())
    void this.audioCtx?.close()
    this.displayStream = null
    this.micStream = null
    this.audioCtx = null
    this.recorder = null
    this.chunks = []
  }
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`
  return `${(n / 1024 ** 3).toFixed(2)} GB`
}

export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (x: number) => String(x).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}
