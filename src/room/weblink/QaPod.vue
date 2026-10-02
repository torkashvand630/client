<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { DropdownMenuItem } from '@nuxt/ui'
import { useQaStore } from './qaStore'
import { useRoomStore } from './room'
import { useAttendeesStore } from './attendees'
import {formatRelative, formatRelativeBig} from './utils'
import {type Question, QuestionStatus} from 'src/model/qaPod_pb.ts'
//import type { Question } from './types'
import UserAvatar from './UserAvatar.vue'
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import {useLocalStore} from "@/stores/localStore.ts";
import PodMenu from "@/room/components/podMenu.vue";

const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);

const us = useUsersStore();
const t = useLocalStore().get;
const store = useQaStore()
const room = useRoomStore()
const attendees = useAttendeesStore()
const toast = useToast()
// Template-friendly alias (auto-unwrapped in the template)
const SELF_ID = computed(() => store.selfId)

function onError(e: unknown) {
  toast.add({ title: (e as Error).message || t('qaRequestFailed'), color: 'error', icon: 'i-lucide-alert-triangle' })
}

// Moderator view mirrors the local user's permissions
watch(
  () => room.canModerate,
  (v) => (store.moderatorView = v),
  { immediate: true }
)

const filterTabs = computed(() => {
  const base = [
    { label: `${t('qaAll')} (${store.counts.all})`, value: 'all' },
    { label: `${t('qaOpen')} (${store.counts.open})`, value: 'open' },
    { label: `${t('qaAnswered')} (${store.counts.answered})`, value: 'answered' },
    /*{ label: `${t('qaMine')} (${store.counts.mine})`, value: 'mine' }*/
  ]
  if (room.canModerate) base.splice(3, 0, { label: `${t('qaDismissed')} (${store.counts.dismissed})`, value: 'dismissed' })
  return base
})

const sortItems = computed(() => [
  { label: t('qaTopVoted'), value: 'top' },
  { label: t('qaNewest'), value: 'newest' },
  { label: t('qaOldest'), value: 'oldest' }
])

// ---------- Ask ----------
const newQuestion = ref('')
async function ask() {
  try {
    await store.ask(newQuestion.value)
    newQuestion.value = ''
    toast.add({ title: t('qaQuestionSubmitted'), icon: 'i-lucide-send', color: 'success' })
  } catch (e) {
    onError(e)
  }
}

// ---------- Answer ----------
const answeringId = ref<string | null>(null)
const answerText = ref('')
const answerPrivate = ref(false)
function startAnswer(q: Question) {
  answeringId.value = q.id
  answerText.value = ''
  answerPrivate.value = false
}
async function submitAnswer() {
  if (!answeringId.value) return
  try {
    await store.answer(answeringId.value, answerText.value, answerPrivate.value)
    answeringId.value = null
    toast.add({ title: t('qaAnswerPosted'), icon: 'i-lucide-check', color: 'success' })
  } catch (e) {
    onError(e)
  }
}

const presenters = computed(() =>
  attendees.attendees.filter((a) => a.role === 'host' || a.role === 'presenter')
)

function menuFor(q: Question): DropdownMenuItem[][] {
  const items: DropdownMenuItem[][] = []
  if (us.perm.qaAnswer) {
    const mod: DropdownMenuItem[] = [
      {label: t('answer'), icon: 'i-lucide-reply', onSelect: () => startAnswer(q)},
    ]
    items.push(mod)
  }

  if (us.perm.qaQuestion) {
    const mod: DropdownMenuItem[] = [
      // { label: t('answer'), icon: 'i-lucide-reply', onSelect: () => startAnswer(q) },
      /*{
        label: t('qaAssignTo'),
        icon: 'i-lucide-user-check',
        children: [
          ...presenters.value.map((p) => ({
            label: p.name,
            type: 'checkbox' as const,
            checked: q.assignedTo === p.name,
            onSelect: () => store.assign(q.id, q.assignedTo === p.name ? undefined : p.name)
          })),
          { label: t('qaUnassign'), icon: 'i-lucide-user-minus', onSelect: () => store.assign(q.id, undefined) }
        ]
      }*/
    ]
    if (q.status !== QuestionStatus.OPEN) mod.push({ label: t('qaReopen'), icon: 'i-lucide-rotate-ccw', onSelect: () => store.setStatus(q.id, QuestionStatus.OPEN) })
    if (q.status !== QuestionStatus.ANSWERED && q.answers.length) mod.push({ label: t('qaMarkAnswered'), icon: 'i-lucide-check', onSelect: () => store.setStatus(q.id, QuestionStatus.ANSWERED) })
    if (q.status !== QuestionStatus.DISMISSED) mod.push({ label: t('qaDismiss'), icon: 'i-lucide-eye-off', onSelect: () => store.setStatus(q.id, QuestionStatus.DISMISSED) })
    items.push(mod)
    items.push([{ label: t('delete'), icon: 'i-lucide-trash-2', color: 'error', onSelect: () => store.remove(q.id) }])
  } else if (q.askedById === SELF_ID.value && q.status === QuestionStatus.OPEN) {
    items.push([{ label: t('qaWithdrawQuestion'), icon: 'i-lucide-trash-2', color: 'error', onSelect: () => store.remove(q.id) }])
  }
  return items
}

function statusBadge(q: Question) {
  return q.status === QuestionStatus.ANSWERED
    ? { color: 'success' as const, label: t('qaAnswered'), icon: 'i-lucide-check' }
    : q.status === QuestionStatus.DISMISSED
      ? { color: 'neutral' as const, label: t('qaDismissed'), icon: 'i-lucide-eye-off' }
      : { color: 'primary' as const, label: t('qaOpen'), icon: 'i-lucide-message-circle' }
}

function avatarColor(id: string) {
  return attendees.find(id)?.avatarColor ?? '#64748b'
}
</script>

<template>
  <div  class="box">
    <div class="boxHeader">
      {{t('webLinks')}}
      <div class="flex gap-3" >
        <USelect variant="soft" v-model="store.sort" :items="sortItems" size="sm" class="w-27 shrink-0 " />
        <pod-menu :pod="pod" :zone="zone" />
      </div>

    </div>
    <div class="boxBody !p-1 filePanel" >
  <div class="flex-1 min-h-0 flex flex-col">
    <!-- Filters -->
    <div class="shrink-0 px-2 pt-2 pb-1 flex items-center gap-2 border-b border-neutral-100 dark:border-neutral-800">
      <UTabs
        :model-value="store.filter"
        :items="filterTabs"
        :content="false"
        color="secondary"
        size="xs"
        class="flex-1 min-w-0 overflow-x-auto pod-scroll"
        :ui="{ list: 'w-max min-w-full' }"
        @update:model-value="(v) => (store.filter = v as typeof store.filter)"
      />

    </div>

    <!-- Questions -->
    <div class="flex-1 min-h-0 overflow-y-auto pod-scroll p-2 space-y-2">
      <div v-if="store.visible.length === 0" class="py-10 text-center text-sm text-neutral-500">
        <UIcon name="i-lucide-message-circle-question" class="size-8 mx-auto mb-2 opacity-40" />
        {{ t('qaNoQuestions') }}
      </div>

      <article
        v-for="q in store.visible"
        :key="q.id"
        class="rounded-lg border p-3 transition"
        :class="
          q.status === QuestionStatus.DISMISSED
            ? 'border-neutral-200 dark:border-neutral-800 opacity-60'
            : q.status === QuestionStatus.ANSWERED
              ? 'border-success/30 bg-success/5'
              : 'border-neutral-200 dark:border-neutral-800 hover:border-primary/40'
        "
      >
        <div class="flex items-start gap-3">
          <!-- Upvote -->
          <button
            type="button"
            class="shrink-0 flex flex-col items-center justify-center w-10 py-1 rounded-md border text-xs transition-colors"
            :class="
              q.upvotes.includes(SELF_ID)
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:border-primary/50 hover:text-primary'
            "
            :aria-pressed="q.upvotes.includes(SELF_ID)"
            :aria-label="t('qaUpvoteQuestion')"
            :disabled="q.status === QuestionStatus.DISMISSED"
            @click="store.toggleUpvote(q.id)"
          >
            <UIcon name="i-lucide-chevron-up" class="size-4" />
            <span class="font-semibold tabular-nums">{{ q.upvotesCount }}</span>
          </button>

          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap mb-1">
              <UserAvatar :name="q.askedBy" :color="avatarColor(q.askedById)" size="xs" />
              <span class="text-xs font-medium">{{ q.askedBy }}</span>
              <span class="text-[11px] text-neutral-400">{{ formatRelativeBig(q.askedAt) }}</span>
              <UBadge :color="statusBadge(q).color" :icon="statusBadge(q).icon" variant="subtle" size="xs">{{ statusBadge(q).label }}</UBadge>
              <UBadge v-if="q.assignedTo" color="neutral" variant="outline" size="xs" icon="i-lucide-user-check">{{ q.assignedTo }}</UBadge>
            </div>

            <p class="text-sm leading-snug">{{ q.text }}</p>

            <!-- Answers -->
            <div v-for="a in q.answers" :key="a.id" class="mt-2 rounded-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-3 py-2">
              <p class="text-[11px] text-neutral-500 flex items-center gap-1.5 mb-0.5">
                <UIcon name="i-lucide-corner-down-right" class="size-3" />
                <b class="text-neutral-700 dark:text-neutral-300">{{ a.answeredBy }}</b>
                · {{ formatRelativeBig(a.answeredAt) }}
                <UBadge v-if="a.privateToAsker" color="neutral" variant="outline" size="xs" icon="i-lucide-lock">{{ t('qaPrivate') }}</UBadge>
              </p>
              <p class="text-sm">{{ a.text }}</p>
            </div>

            <!-- Inline answer composer -->
            <form v-if="answeringId === q.id" class="mt-2 space-y-2" @submit.prevent="submitAnswer">
              <UTextarea v-model="answerText" :rows="2" autofocus :placeholder="t('qaAnswerPlaceholder')" class="w-full" />
              <div class="flex flex-wrap items-center gap-2">
                <UCheckbox v-model="answerPrivate" :label="t('qaReplyPrivately')" size="sm" />
                <div class="flex-1" />
                <UButton size="xs" color="neutral" variant="ghost" :label="t('cancel')" @click="answeringId = null" />
                <UButton size="xs" type="submit" :label="t('qaPostAnswer')" icon="i-lucide-send" :disabled="!answerText.trim()" />
              </div>
            </form>

            <!-- Moderator quick actions -->
            <div v-else-if="q.status === QuestionStatus.OPEN" class="mt-2 flex flex-wrap gap-1">
              <UButton v-if="us.perm.qaAnswer" size="xs" variant="soft" icon="i-lucide-reply" :label="t('answer')" @click="startAnswer(q)" />
              <UButton v-if="us.perm.qaQuestion" size="xs" color="neutral" variant="ghost" icon="i-lucide-eye-off" :label="t('qaDismiss')" @click="store.setStatus(q.id, QuestionStatus.DISMISSED)" />
            </div>
          </div>

          <UDropdownMenu v-if="menuFor(q).length" :items="menuFor(q)" :content="{ align: 'end' }">
            <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-more-horizontal" :aria-label="t('qaQuestionOptions')" />
          </UDropdownMenu>
        </div>
      </article>
    </div>

    <!-- Ask composer -->
    <footer v-if="us.perm.qaQuestion" class="shrink-0 p-2 border-t border-neutral-100 dark:border-neutral-800">
      <form class="flex items-end gap-2" @submit.prevent="ask">
        <UTextarea
          v-model="newQuestion"
          :rows="1"
          autoresize
          :maxrows="4"
          :placeholder="t('qaAskPlaceholder')"
          class="flex-1"
          @keydown.enter.exact.prevent="ask"
        />
        <UButton type="submit" icon="i-lucide-send" :aria-label="t('qaSubmitQuestion')" :disabled="!newQuestion.trim()" />
      </form>
<!--      <p v-if="room.canModerate && store.counts.answered" class="mt-1 text-right">-->
<!--        <UButton size="xs" variant="link" color="neutral" label="Clear answered" @click="store.clearAnswered()" />-->
<!--      </p>-->
    </footer>
  </div>
    </div>
  </div>
</template>
