<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { DropdownMenuItem } from '@nuxt/ui'
import { useLinksStore } from './links'
import { useRoomStore } from './room'
import {formatRelative, formatRelativeBig, hostnameOf} from './utils'
//import type { WebLink } from './types'
import type {WebLink } from 'src/model/webLink_pb.ts' // './types'
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import appData from "@/plugins/appData.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import {useLocalStore} from "@/stores/localStore.ts";
import PodMenu from "@/room/components/podMenu.vue";

const store = useLinksStore()
const room = useRoomStore()
const toast = useToast()
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);

const us = useUsersStore();
const t = useLocalStore().get;

const sortItems = [
  { label: 'Newest first', value: 'newest' },
  { label: 'Oldest first', value: 'oldest' },
  { label: 'Title A–Z', value: 'title' },
  { label: 'Most clicked', value: 'popular' }
]

// ---------- Add / edit dialog ----------
const dialogOpen = ref(false)
const editingId = ref<string | null>(null)
const form = reactive({ title: '', url: '', description: '' })
const formError = ref('')

function openAdd() {
  editingId.value = null
  form.title = ''
  form.url = ''
  form.description = ''
  formError.value = ''
  dialogOpen.value = true
}

function openEdit(link: WebLink) {
  editingId.value = link.id
  form.title = link.title
  form.url = link.url
  form.description = link.description ?? ''
  formError.value = ''
  dialogOpen.value = true
}

async function submit() {
  formError.value = ''
  try {
    if (editingId.value) {
      await store.update(editingId.value, { ...form })
      toast.add({ title: 'Link updated', icon: 'i-lucide-check', color: 'success' })
    } else {
      const l = await store.add({ ...form })
      toast.add({ title: 'Link shared', description: l.title, icon: 'i-lucide-link', color: 'success' })
    }
    dialogOpen.value = false
  } catch (e) {
    formError.value = (e as Error).message
  }
}

async function copy(url: string) {
  try {
    await navigator.clipboard.writeText(url)
    toast.add({ title: 'Copied to clipboard', icon: 'i-lucide-clipboard-check' })
  } catch {
    toast.add({ title: 'Could not copy', color: 'error' })
  }
}

function menuFor(link: WebLink): DropdownMenuItem[][] {
  const items: DropdownMenuItem[][] = [
    [
      { label: 'Open in new tab', icon: 'i-lucide-external-link', onSelect: () => store.open(link.id) },
      { label: 'Copy URL', icon: 'i-lucide-copy', onSelect: () => copy(link.url) }
    ]
  ]
  if (room.canModerate) {
    items.push([
      {
        label: store.broadcastedId === link.id ? 'Stop browsing everyone' : 'Browse everyone to link',
        icon: 'i-lucide-radio',
        onSelect: () => store.broadcast(link.id)
      },
      { label: 'Edit', icon: 'i-lucide-pencil', onSelect: () => openEdit(link) },
      {
        label: 'Delete',
        icon: 'i-lucide-trash-2',
        color: 'error',
        onSelect: () => {
          store.remove(link.id)
          toast.add({ title: 'Link removed', icon: 'i-lucide-trash-2', color: 'neutral' })
        }
      }
    ])
  }
  return items
}

const list = computed(() => store.sorted)
</script>

<template>
  <div  class="box">
    <div class="boxHeader">
      {{t('webLinks')}}
      <pod-menu :pod="pod" :zone="zone" />
    </div>
    <div class="boxBody !p-1 filePanel" >
  <div class="flex-1 min-h-0 flex flex-col">
    <!-- Toolbar -->
    <div class="shrink-0 p-2 flex items-center gap-2 border-b border-neutral-100 dark:border-neutral-800">
      <UInput v-model="store.search" icon="i-lucide-search" placeholder="Search links" size="sm" class="flex-1 min-w-0" />
      <USelect v-model="store.sort" :items="sortItems" size="sm" class="w-30 max-sm:hidden  sm:flex  " />
      <UButton v-if="room.canModerate" size="sm" icon="i-lucide-plus" label="Add" @click="openAdd" />
    </div>

    <!-- Broadcast banner -->
    <div
      v-if="store.broadcasted"
      class="shrink-0 mx-2 mt-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 flex items-center gap-2 text-xs"
    >
      <UIcon name="i-lucide-radio" class="size-4 text-primary animate-pulse" />
      <span class="flex-1 min-w-0 truncate">
        Host is browsing everyone to <b>{{ store.broadcasted.title }}</b>
      </span>
      <UButton size="xs" label="Open" variant="soft" @click="store.open(store.broadcasted.id)" />
      <UButton v-if="room.canModerate" size="xs" color="neutral" variant="ghost" icon="i-lucide-x" aria-label="Stop broadcast" @click="store.broadcast(null)" />
    </div>

    <!-- List -->
    <div class="flex-1 min-h-0 overflow-y-auto pod-scroll p-2 space-y-2">
      <div v-if="list.length === 0" class="py-10 text-center text-sm text-neutral-500">
        <UIcon name="i-lucide-link-2-off" class="size-8 mx-auto mb-2 opacity-50" />
        No links yet.
      </div>

      <article
        v-for="link in list"
        :key="link.id"
        class="group rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 hover:border-primary/40 hover:shadow-sm transition"
        :class="store.broadcastedId === link.id && 'ring-1 ring-primary/40'"
      >
        <div class="flex items-start gap-3">
          <span class="mt-0.5 inline-flex items-center justify-center size-8 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-500 shrink-0">
            <UIcon name="i-lucide-globe" class="size-4" />
          </span>
          <div class="flex-1 min-w-0">
            <button
              type="button"
              class="text-left text-sm font-medium hover:text-primary hover:underline truncate block max-w-full"
              @click="store.open(link.id)"
            >
              {{ link.title }}
            </button>
            <p class="text-[11px] text-neutral-500 truncate">{{ hostnameOf(link.url) }}</p>
            <p v-if="link.description" class="text-xs text-neutral-600 dark:text-neutral-400 mt-1 line-clamp-2">
              {{ link.description }}
            </p>
            <p class="text-[11px] text-neutral-400 mt-1.5 flex items-center gap-2">
              <span>{{ link.addedBy }}</span>
              <span>·</span>
              <span>{{ formatRelativeBig(link.addedAt) }}</span>
              <span>·</span>
              <span class="inline-flex items-center gap-1"><UIcon name="i-lucide-mouse-pointer-click" class="size-3" />{{ link.clicks }}</span>
            </p>
          </div>
          <div class="flex items-center gap-0.5 shrink-0">
            <UTooltip text="Open">
              <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-external-link" aria-label="Open link" @click="store.open(link.id)" />
            </UTooltip>
            <UDropdownMenu :items="menuFor(link)" :content="{ align: 'end' }">
              <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-more-horizontal" aria-label="Link options" />
            </UDropdownMenu>
          </div>
        </div>
      </article>
    </div>

    <!-- Add / Edit modal -->
    <UModal v-model:open="dialogOpen" :title="editingId ? 'Edit link' : 'Share a web link'" description="Attendees will see this link in the pod.">
      <template #body>
        <form id="link-form" class="space-y-4" @submit.prevent="submit">
          <UFormField label="URL" required :error="formError || undefined">
            <UInput v-model="form.url" icon="i-lucide-link" placeholder="https://example.com" class="w-full" autofocus />
          </UFormField>
          <UFormField label="Title" help="Defaults to the URL when left blank">
            <UInput v-model="form.title" placeholder="Readable title" class="w-full" />
          </UFormField>
          <UFormField label="Description">
            <UTextarea v-model="form.description" :rows="2" placeholder="Optional context" class="w-full" />
          </UFormField>
        </form>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton color="neutral" variant="ghost" label="Cancel" @click="dialogOpen = false" />
          <UButton form="link-form" type="submit" :label="editingId ? 'Save' : 'Share link'" icon="i-lucide-check" :disabled="!form.url.trim()" />
        </div>
      </template>
    </UModal>
  </div>
    </div>
  </div>
</template>
