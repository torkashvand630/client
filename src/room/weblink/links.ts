import {defineStore} from 'pinia'
import {computed, ref} from 'vue'
import type {WebLink } from 'src/model/webLink_pb.ts' // './types'
import type {WebLink as WebLinkOrg} from  './types'
import {realtime} from './services/realtime'
import {linkFromPb} from './services/mappers'
import {
    AddLinkRequestSchema,
    BroadcastLinkRequestSchema,
    LinkIdRequestSchema,
    UpdateLinkRequestSchema
} from './gen/meetpods/v1/rpc_pb'
import {type WebLink as PbWebLink, WebLinkSchema} from './gen/meetpods/v1/models_pb'
import type {Event} from './gen/meetpods/v1/events_pb'
import {isValidUrl, minutesAgo, minutesAgoBig} from './utils'

import {useUsersStore} from "@/room/users/usersStore.ts";
import signalHelper from "@/room/plugins/signalHelper.ts";
import {type WebLinkMessage, WebLinkMessageType} from "@/model/webLink_pb.ts";

export type LinkSort = 'newest' | 'oldest' | 'title' | 'popular'

/**
 * Web Links pod store — server-backed.
 */
export const useLinksStore = defineStore(
  'webLink',
  () => {
    const links = ref<WebLink[]>([ {
        id: 'l_1',
        title: 'Vue.js Documentation',
        url: 'https://vuejs.org/guide/introduction.html',
        description: 'Official guide for Vue 3 – Composition API, reactivity and more.',
        addedBy: 'Amira Haddad',
        addedAt: minutesAgoBig(26),
        clicks: 7
    } as WebLink,
        {
            id: 'l_2',
            title: 'Pinia – Intuitive store for Vue',
            url: 'https://pinia.vuejs.org/',
            description: 'State management library we are using for every pod.',
            addedBy: 'You',
            addedAt: minutesAgoBig(21),
            clicks: 4
        } as WebLink])
    const search = ref('')
    const sort = ref<LinkSort>('newest')
    /** Link the host has "pushed" to everyone (Adobe Connect's "Browse To") */
    const broadcastedId = ref<string | null>('l_2')

    const sorted = computed(() => {
      const q = search.value.trim().toLowerCase()
      const list = links.value.filter(
        (l) =>
          !q ||
          l.title.toLowerCase().includes(q) ||
          l.url.toLowerCase().includes(q) ||
          (l.description ?? '').toLowerCase().includes(q)
      )
      switch (sort.value) {
        case 'oldest':
          return [...list].sort((a, b) => Number(a.addedAt - b.addedAt))
        case 'title':
          return [...list].sort((a, b) => a.title.localeCompare(b.title))
        case 'popular':
          return [...list].sort((a, b) => b.clicks - a.clicks)
        default:
          return [...list].sort((a, b) => Number(b.addedAt - a.addedAt))
      }
    })

    const count = computed(() => links.value.length)
    const broadcasted = computed(() => links.value.find((l) => l.id === broadcastedId.value) ?? null)

    // ---------- Server sync ----------
    function hydrate(list: WebLink[], broadcastId: string) {
      links.value = list //.map(linkFromPb)
      broadcastedId.value = broadcastId || null
    }

    function upsert(l: WebLink) {
      //const next = linkFromPb(l)
      const i = links.value.findIndex((x) => x.id === l.id)
      if (i >= 0) links.value[i] = l
      else links.value.unshift(l)
    }

   /* function applyEvent(ev: Event) {
      switch (ev.payload.case) {
        case 'linkUpserted':
          upsert(ev.payload.value)
          break
        case 'linkRemoved':
          links.value = links.value.filter((l) => l.id !== ev.payload.value!.id)
          if (broadcastedId.value === ev.payload.value!.id) broadcastedId.value = null
          break
        case 'linkBroadcast':
          broadcastedId.value = ev.payload.value.id || null
          break
      }
    }*/

    // ---------- Actions (RPC) ----------
    function normalize(url: string) {
      let u = url.trim()
      if (u && !/^https?:\/\//i.test(u)) u = `https://${u}`
      if (!isValidUrl(u)) throw new Error('Please enter a valid http(s) URL')
      return u
    }



    async function add(input: { title: string; url: string; description?: string }) {
        const url = normalize(input.url)
        const d = {
            url: url,
            title: input.title,
            description: input.description,
        } as WebLink

        const cm = {} as  WebLinkMessage
        cm.type = WebLinkMessageType.webLink_add;
        cm.item = d
        signalHelper.sendMessage('WebLinkMessage' , cm)
        return d

      const created = await realtime.rpc(
        'links.add',
        AddLinkRequestSchema,
        { title: input.title.trim(), url, description: input.description?.trim() ?? '' },
        WebLinkSchema
      )
      return linkFromPb(created)
    }

    async function update(id: string, patch: { title?: string; url?: string; description?: string }) {
      const current = links.value.find((l) => l.id === id)
      if (!current) return
      const url = normalize(patch.url ?? current.url)

        const d = {
          id: id,
            url: url,
            title: patch.title,
            description: patch.description,
        } as WebLink

        const cm = {} as  WebLinkMessage
        cm.type = WebLinkMessageType.webLink_edit;
        cm.item = d
        signalHelper.sendMessage('WebLinkMessage' , cm)
        console.log(cm)
        return

     /* await realtime.rpc('links.update', UpdateLinkRequestSchema, {
        id,
        url,
        title: (patch.title ?? current.title).trim(),
        description: (patch.description ?? current.description ?? '').trim()
      })*/
    }
      async function remove(id: string) {
          const cm = {} as  WebLinkMessage
          cm.type = WebLinkMessageType.webLink_remove;
          cm.id=id
          signalHelper.sendMessage('WebLinkMessage' , cm)
          console.log(cm)
      }
   // const remove = (id: string) => realtime.rpc('links.remove', LinkIdRequestSchema, { id })

    function open(id: string) {
      const l = links.value.find((x) => x.id === id)
      if (!l) return
      window.open(l.url, '_blank', 'noopener,noreferrer')
        const cm = {} as  WebLinkMessage
        cm.type = WebLinkMessageType.webLink_click;
        cm.id=id
        signalHelper.sendMessage('WebLinkMessage' , cm)
        console.log(cm)
      //void realtime.rpc('links.click', LinkIdRequestSchema, { id })
    }
      async function broadcast(id: string) {
          const cm = {} as  WebLinkMessage
          cm.type = WebLinkMessageType.webLink_broadcast;
          cm.id=id
          signalHelper.sendMessage('WebLinkMessage' , cm)
          console.log(cm)
      }
    //const broadcast = (id: string | null) => realtime.rpc('links.broadcast', BroadcastLinkRequestSchema, { id: id ?? '' })

    function reset() {
      search.value = ''
      sort.value = 'newest'
    }

    return {
      links,
      search,
      sort,
      broadcastedId,
      sorted,
      count,
      broadcasted,
      hydrate,
      add,
      update,
      remove,
      open,
      broadcast,
      reset
    }
  },
  { persist: true, persistPaths: ['sort'] }
)
