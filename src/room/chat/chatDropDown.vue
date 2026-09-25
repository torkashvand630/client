<template>
  <UPopover v-model:open="open" :reference="anchor" :content="{ side: 'bottom', align: 'start', sideOffset: 4  }" :ui="{ content: 'z-51' }" >
    <template #content>
      <div style="width: 280px">
        <UTabs
            v-model="tab"
            :items="items"
            :content="true"
            color="primary"
            variant="link"
            size="sm"
            :ui="{ trigger: '!px-1 !py-1', list: 'chatDropDownTabList' }"
        >
          <template #leading="{ item }">
            <div class="deopDownTabItem">
              <UIcon :name="item.hugeIcon" class="text-base" />
              <span class="whitespace-nowrap">{{ item.tabLabel }}</span>
            </div>
          </template>
          <template #label>&#8203;</template>

          <template #reply>
            <div class="tabPanelBody">
              <UTextarea v-model="chatStore.replyText" placeholder="" :rows="3" class="block mb-2.5 w-[95%] text-xs" />
              <UButton color="neutral" variant="soft" size="sm" type="button" :label="t('send')" :icon="piIcon('send')" @click="chatService.reply()" />
            </div>
          </template>

          <template #edit>
            <div class="tabPanelBody">
              <UTextarea v-model="chatStore.currentClone.Text" placeholder="Normal" :rows="3" class="block mb-2.5 w-[95%] text-xs" />
              <UButton color="neutral" variant="soft" size="sm" type="button" :label="t('edit')" :icon="piIcon('pen-to-square')" @click="chatService.edit()" />
            </div>
          </template>

          <template #copy>
            <div class="tabPanelBody">
              <UButton color="neutral" variant="soft" size="sm" type="button" :label="t('copy')" :icon="piIcon('clone')" @click="copyChat" />
            </div>
          </template>

          <template #pin>
            <div class="tabPanelBody">
              <UButton v-if="chatStore.pinChatId!==chatStore.current.ID" color="neutral" variant="soft" size="sm" type="button" label="pin message" :icon="piIcon('thumbtack')" @click="chatService.pin(chatStore.current.ID)" />
              <UButton v-else color="neutral" variant="soft" size="sm" type="button" label="unPin message" :icon="piIcon('bookmark')" @click="chatService.pin('')" />
            </div>
          </template>

          <template #delete>
            <div class="tabPanelBody">
              <UButton color="neutral" variant="soft" size="sm" type="button" :label="t('deleteThisChat')" :icon="piIcon('trash')" @click="chatService.deleteChat()" />
            </div>
          </template>

          <template #reaction>
            <div class="tabPanelBody">
              <reaction-form/>
            </div>
          </template>
        </UTabs>
        <div style="font-size: 10px ; text-align: center;padding: 4px;">{{appTimer.convertLocalTime(chatStore.current.InsertTime, localStore.current.name)}}</div>
      </div>
    </template>
  </UPopover>
</template>
<script setup>
import {computed, onMounted, ref} from "vue";
import {useLocalStore} from "src/stores/localStore.ts";
import {useChatStore} from "src/room/chat/chatStore.ts";
import {useUsersStore} from "src/room/users/usersStore.ts";
import chatService from "src/room/chat/chatService.js";
import appTimer from 'src/components/appTimer/appTimer.ts';
import chatReactionService from "src/room/chat/chatReaction.js";
import ReactionForm from "src/room/chat/reactionForm.vue";
import { icons, piIcon } from "src/ui/icons";

const localStore = useLocalStore();
const t = useLocalStore().get;
const chatStore = useChatStore();
const us = useUsersStore();

const open = ref(false);
/** Anchor element the popover is positioned against (set from the click event). */
const anchor = ref(null);
const tab = computed({
  get: () => chatStore.tab,
  set: (v) => (chatStore.tab = v),
});

/**
 * PrimeVue's `Menu` had an imperative `toggle(event)` / `hide()` API which the
 * rest of the chat code relies on. Nuxt UI's popover is declarative, so we
 * expose the same shape through `chatStore.menuRef`.
 */
const menuApi = {
  toggle(event) {
    const el = event?.currentTarget ?? event?.target;
    if (el) anchor.value = el;
    open.value = !open.value;
  },
  show(event) {
    const el = event?.currentTarget ?? event?.target;
    if (el) anchor.value = el;
    open.value = true;
  },
  hide() {
    open.value = false;
  },
};

const items = computed(() => {
  const list = [];
  if (us.perm.chat) {
    list.push({ value: 'reply', slot: 'reply', tabLabel: t('reply'), hugeIcon: icons.mailReply });
  }
  if (us.me.role || us.me.id === chatStore.current.UserId) {
    list.push({ value: 'edit', slot: 'edit', tabLabel: t('edit'), hugeIcon: icons.pencilEdit });
  }
  list.push({ value: 'copy', slot: 'copy', tabLabel: t('copy'), hugeIcon: icons.copy });
  if (us.me.role && us.perm.chat && !chatStore.current.IsPrivate) {
    const pinned = chatStore.pinChatId === chatStore.current.ID;
    list.push({
      value: 'pin',
      slot: 'pin',
      tabLabel: pinned ? 'unPin' : 'pin',
      hugeIcon: pinned ? icons.bookmark : icons.pin,
    });
  }
  if (us.me.role && us.perm.chat && chatStore.pinChatId !== chatStore.current.ID) {
    list.push({ value: 'delete', slot: 'delete', tabLabel: t('delete'), hugeIcon: icons.trash });
  }
  if (us.perm.chat && !chatStore.current.IsPrivate) {
    list.push({ value: 'reaction', slot: 'reaction', tabLabel: t('reaction'), hugeIcon: icons.heart });
  }
  return list;
});

function copyChat() {
  navigator.clipboard.writeText(chatStore.current.Text);
  setTimeout(() => {
    chatStore.menuRef.hide()
  }, 500)
}

onMounted(() => {
  chatStore.menuRef = menuApi;
});
</script>

<style scoped>
.deopDownTabItem {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 2px 6px;
  margin-bottom: 0;
  font-weight: normal;
  font-size: 11px;
}

.tabPanelBody {
  display: flex;
  flex-direction: column;
  gap: 5px;
  align-items: center;
  min-height: 130px;
  justify-content: center;
  padding: 5px;
}

:deep(.chatDropDownTabList) {
  /*background: var(--ui-color-neutral-200) !important;*/
}

.dark :deep(.chatDropDownTabList) {
  /*background: var(--ui-color-neutral-950) !important;*/
}
</style>
