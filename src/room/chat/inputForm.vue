<template>
  <form v-if="!us.me.IsRecorder"  @submit.prevent="submit">
    <div class="boxHeader"   >

      <div class="chatField">
        <UPopover :ui="{ content: 'z-51' }">
          <UButton icon="i-solar-smile-circle-linear" size="xs" variant="ghost" color="neutral" aria-label="Insert emoji" />
          <template #content>
            <div class="flex flex-wrap gap-0.5 p-1.5" style="max-width: 12rem">
              <button
                  v-for="emoji in REACTION_PALETTE"
                  :key="emoji"
                  type="button"
                  class="rounded p-1 text-base leading-none hover:bg-elevated"
                  @click="insertEmoji(emoji)"
              >
                {{ emoji }}
              </button>
            </div>
          </template>
        </UPopover>
        <UInput
            ref="myRef"
            v-if="us.perm.chat"
            variant="soft"
            v-model="chatStore.inputText"
            :placeholder="chatStore.getPlaceHolder"
            :class="'chatInput ' + (chatStore.isPrivate ? 'chatInputPrivate' : '') "
            :ui="{ base: 'w-full' }"
        >
          <template #trailing>
            <UButton
                v-if="chatStore.inputText.length > 0"
                color="neutral"
                variant="link"
                size="sm"
                :icon="piIcon('send')"
                :class="submitting ? 'animate-spin' : ''"
                aria-label="send"
                @click="submit"
            />
            <UDropdownMenu
                v-else-if="chatStore.chanelList.size>0 || (usePanelStore().activePanel==PanelType.Conference && ls.id>3)"
                :items="menuItems"
                :content="{ align: 'end', sideOffset: 6 }"
                @update:open="onMenuOpen"
                :ui="{ content: ' z-51' }"
            >
              <UButton color="neutral" variant="link" size="sm" :icon="piIcon('angle-down')" aria-label="chat menu" />
            </UDropdownMenu>
          </template>
        </UInput>
        <span v-else style="display: flex;padding: 10px"  >{{chatStore.getPlaceHolder}}</span>
      </div>

      <pod-menu :pod="pod" :zone="zone" />
    </div>
  </form>
</template>

<script setup lang="ts">
import { piIcon } from "src/ui/icons";
import { legacyMenuItems, type LegacyMenuItem } from "src/ui/menu";
import chatService from 'src/room/chat/chatService';
import { useChatStore } from 'src/room/chat/chatStore';
import { useLocalStore } from 'src/stores/localStore';
import { computed, onMounted, onUnmounted, ref } from 'vue';

import { useUsersStore } from 'src/room/users/usersStore';
import {usePanelStore} from "src/room/panelManager/panelStore.ts";
import {PanelType} from "src/model/messaging_pb.ts";
import {useLayoutStore} from "src/room/layout/layoutStore.ts";
import IconArrow from "@/assets/icon/iconArrow.vue";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import PodMenu from "@/room/components/podMenu.vue";
import {REACTION_PALETTE} from "@/room/types";
const layout = useLayoutMStore();
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
const t = useLocalStore().get;
const myRef = ref();
const chatStore = useChatStore();
const us = useUsersStore();
const submitting = ref(false);
const items = ref<LegacyMenuItem[]>([]);
const ls= useLayoutStore();
const menuItems = computed(() => legacyMenuItems(items.value));

function forceShowChatPanel() {
  ls.chatForceMobileShow=!ls.chatForceMobileShow;
  ls.sidebarChatShow = false;
  ls.drawer=false;
}

function insertEmoji(emoji: string) {
  chatStore.inputText = `${chatStore.inputText }${chatStore.inputText .endsWith(' ') || !chatStore.inputText  ? '' : ' '}${emoji} `
  myRef.value?.textareaRef?.focus()
}

function buildMenu() {
  items.value=[]
  if(usePanelStore().activePanel==PanelType.Conference && ls.id>3){
    items.value.push(
        {
          label: '',
          items: [
            {
              label: t('showChatPanel'),
              icon: 'pi pi-qrcode',
              command: () => {
                forceShowChatPanel()
              }
            }
          ]
        }
    );
    items.value.push({
      separator: true
    },)
  }
  if (chatStore.isPrivate){
    items.value.push(
        {
          label: '',
          items: [
            {
              label: t('returnToPublicChat'),
              icon: 'pi pi-comments',
              command: () => {
                chatService.switchPrivateOrPublic(false)
              }
            }
          ]
        }
    );
    items.value.push({
      separator: true
    },)
  }

  if(chatStore.chanelList.size>0){

    let m: LegacyMenuItem = {
      label: t('send_private_chat'),
      items: []
    }
    chatStore.chanelList.forEach((a , b) => {
      let c ={
        label: a,
        icon: 'pi pi-user',
        command: () => {
          selectUserForChat(b)
        }
      }
      m.items!.push(c);
    })

    items.value.push(m)
  }
}

function onMenuOpen(open: boolean) {
  if (open) buildMenu();
}

const submit = function() {
  let t = chatStore.inputText;
  if (t.trim() == '') return;
  submitting.value = true;
  setTimeout(() => {
    submitting.value = false;
  }, 1000);
  console.log(t);
  chatService.send(t);
};
function selectUserForChat(id: string) {
  console.log(id)
  chatStore.isPrivate = true
  chatStore.toUserId = id
  chatService.switchPrivate(id)
 // chatService.openChatPanel();
}

onMounted(() => {
  buildMenu();
});
</script>



<style scoped>
.chatInput {
  max-height: 35px;
  width: 100%;

  border-radius: 2px!important;
  font-size: 12px!important;
  background: none;
}

.chatField {
  width: 100%;
  margin: 0;
  height: 100%;
  padding: 0;
  display: flex;
}
</style>
