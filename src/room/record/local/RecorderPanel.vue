<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRecorderStore, type Recording } from './recorder.ts'
//import { useRoomStore } from '@/stores/room'
import { formatBytes, formatDuration } from './recorderService.ts'
import { formatRelative } from '../../utils/format.ts'

const open = defineModel<boolean>('open', { default: false })

const rec = useRecorderStore()
//const room = useRoomStore()
const toast = useToast()

// live timer
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => (timer = setInterval(() => (now.value = Date.now()), 500)))
onBeforeUnmount(() => timer && clearInterval(timer))
const elapsed = computed(() => formatDuration(rec.elapsed(now.value)))

const preview = ref<Recording | null>(null)

async function start() {
  try {
    await rec.start()
    toast.add({ title: 'Recording started', description: 'Pick the tab or window you want to capture.', icon: 'i-lucide-circle-dot', color: 'error' })
  } catch (e) {
    if (rec.error) toast.add({ title: 'Could not start recording', description: rec.error, color: 'error' })
  }
}

async function stop() {
  const r = await rec.stop()
  if (r) {
    toast.add({
      title: 'Recording saved',
      description: `${r.name} · ${formatDuration(r.durationMs)} · ${formatBytes(r.sizeBytes)}`,
      icon: 'i-lucide-film',
      color: 'success',
      actions: [{ label: 'Download', onClick: () => rec.download(r) }]
    })
  } else if (rec.error) {
    toast.add({ title: 'Recording failed', description: rec.error, color: 'error' })
  }
}
</script>

<template>
  <USlideover v-model:open="open" title="Recorder" description="Record this meeting locally as an MP4 file.">
    <template #body>
      <div class="space-y-5">
        <!-- Unsupported -->
        <UAlert
          v-if="!rec.supported"
          color="error"
          variant="subtle"
          icon="i-lucide-monitor-off"
          title="Recording not available"
          description="This browser does not support screen capture with MediaRecorder. Use a recent Chrome, Edge or Safari."
        />

        <template v-else>
          <!-- Format notice -->
          <UAlert
            v-if="!rec.mp4Supported"
            color="warning"
            variant="subtle"
            icon="i-lucide-file-video"
            title="MP4 not supported here"
            description="Your browser cannot encode MP4 directly; recordings will be saved as WebM. Chrome 126+, Edge and Safari 18+ produce MP4."
          />

          <!-- Status card -->
          <UCard :ui="{ body: 'p-4 sm:p-4' }">
            <div class="flex items-center gap-4">
              <span
                class="relative inline-flex items-center justify-center size-14 rounded-full"
                :class="rec.isActive ? 'bg-error/10 text-error' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'"
              >
                <span v-if="rec.state === 'recording'" class="absolute inset-0 rounded-full bg-error/20 animate-ping" />
                <UIcon
                  :name="rec.state === 'paused' ? 'i-lucide-pause' : rec.state === 'stopping' || rec.state === 'starting' ? 'i-lucide-loader-circle' : 'i-lucide-circle-dot'"
                  class="size-7 relative"
                  :class="(rec.state === 'stopping' || rec.state === 'starting') && 'animate-spin'"
                />
              </span>
              <div class="flex-1 min-w-0">
                <p class="text-xs uppercase tracking-wide text-neutral-500">
                  {{ rec.state === 'idle' ? 'Ready' : rec.state === 'paused' ? 'Paused' : rec.state === 'starting' ? 'Starting…' : rec.state === 'stopping' ? 'Finalising…' : 'Recording' }}
                </p>
                <p class="text-3xl font-semibold tabular-nums leading-tight">{{ elapsed }}</p>
                <p class="text-xs text-neutral-500">Output: <b>{{ rec.mp4Supported ? 'MP4 (H.264/AAC)' : 'WebM' }}</b></p>
              </div>
            </div>

            <div class="mt-4 flex flex-wrap gap-2">
              <UButton
                v-if="!rec.isActive"
                color="error"
                icon="i-lucide-circle-dot"
                label="Start recording"
                :loading="rec.state === 'starting'"
                @click="start"
              />
              <template v-else>
                <UButton
                  v-if="rec.state === 'recording'"
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-pause"
                  label="Pause"
                  @click="rec.pause()"
                />
                <UButton
                  v-else-if="rec.state === 'paused'"
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-play"
                  label="Resume"
                  @click="rec.resume()"
                />
                <UButton
                  color="error"
                  icon="i-lucide-square"
                  label="Stop & save"
                  :loading="rec.state === 'stopping'"
                  @click="stop"
                />
                <UButton color="neutral" variant="ghost" icon="i-lucide-x" label="Discard" @click="rec.cancel()" />
              </template>
            </div>
          </UCard>

          <!-- Options -->
          <fieldset class="space-y-3" :disabled="rec.isActive">
            <legend class="text-xs font-semibold uppercase tracking-wide text-neutral-500 mb-1">Sources</legend>
            <USwitch v-model="rec.includeSystemAudio" label="Capture tab / system audio" description="Offered by the browser share dialog (tab audio works best)." />
            <USwitch v-model="rec.includeMic" label="Include my microphone" description="Mixed into the same audio track." />
            <USwitch
              v-model="rec.announceToRoom"
              label="Show REC indicator to attendees"
              description="Toggles the room-wide recording flag while you record."
            />
          </fieldset>

          <!-- Recordings -->
          <section>
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                Recordings <span class="text-neutral-400 font-normal">({{ rec.recordings.length }})</span>
              </h3>
              <UButton v-if="rec.recordings.length" size="xs" variant="link" color="neutral" label="Clear all" @click="rec.clear()" />
            </div>

            <p v-if="!rec.recordings.length" class="text-sm text-neutral-500 py-6 text-center border border-dashed rounded-lg border-neutral-200 dark:border-neutral-800">
              No recordings yet. Files stay in this browser tab until you download them.
            </p>

            <ul v-else class="space-y-2">
              <li
                v-for="r in rec.recordings"
                :key="r.id"
                class="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 flex items-start gap-3"
              >
                <span class="inline-flex items-center justify-center size-9 rounded-md bg-primary/10 text-primary shrink-0">
                  <UIcon name="i-lucide-film" class="size-4" />
                </span>
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-medium truncate">{{ r.name }}</p>
                  <p class="text-[11px] text-neutral-500">
                    {{ formatDuration(r.durationMs) }} · {{ formatBytes(r.sizeBytes) }} ·
                    <span class="uppercase">{{ r.container }}</span> · {{ formatRelative(r.createdAt) }}
                  </p>
                </div>
                <div class="flex items-center gap-0.5 shrink-0">
                  <UTooltip text="Preview">
                    <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-play" aria-label="Preview" @click="preview = r" />
                  </UTooltip>
                  <UTooltip text="Download">
                    <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-download" aria-label="Download" @click="rec.download(r)" />
                  </UTooltip>
                  <UTooltip text="Delete">
                    <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-trash-2" aria-label="Delete" @click="rec.remove(r.id)" />
                  </UTooltip>
                </div>
              </li>
            </ul>
          </section>

          <p class="text-[11px] text-neutral-400 leading-relaxed">
            Recording happens entirely in your browser with the MediaRecorder API — nothing is uploaded to the
            server. Large recordings are held in memory, so download them before closing the tab.
          </p>
        </template>
      </div>
    </template>
  </USlideover>

  <!-- Preview modal -->
  <UModal :open="!!preview" :title="preview?.name" :ui="{ content: 'max-w-3xl' }" @update:open="(v) => !v && (preview = null)">
    <template #body>
      <video
        v-if="preview"
        :src="preview.url"
        controls
        autoplay
        playsinline
        webkit-playsinline
        class="w-full rounded-lg bg-black aspect-video"
      />
    </template>
    <template #footer>
      <div class="flex justify-end gap-2 w-full">
        <UButton color="neutral" variant="ghost" label="Close" @click="preview = null" />
        <UButton icon="i-lucide-download" label="Download" @click="preview && rec.download(preview)" />
      </div>
    </template>
  </UModal>
</template>
