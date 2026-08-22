<template>
  <USlideover
      v-model:open="ls.drawer"
      :side="localStore.isRtl ? 'right' : 'left'"
      :ui="{ content: 'w-[420px] max-w-full' }"
  >
    <template #content>
      <div class="flex h-full w-full flex-col overflow-hidden p-4">
        <chats v-if="ls.sidebarChatShow" />
        <users v-if="ls.sidebarUsersShow" />
      </div>
    </template>
  </USlideover>
  <div class="topbar-brand">
    <div class="iconBadgeItem">
      <UButton variant="ghost" color="neutral" size="sm" @click="chatIconClick" aria-haspopup="true" style="padding: 3px" class="rounded-full">
        <icon-chat />
      </UButton>
      <span v-if="!ls.chatPanelIsVisible && chatStore.unReadMessage>0" class="iconBadge iconBadgeChat bg-primary">{{ chatStore.unReadMessage }}</span>
    </div>

    <div v-if="chatStore.getPrivateChanel.length>0 && false" >
      <UDropdownMenu :items="menuItems" @update:open="onMenuOpen">
        <UButton variant="ghost" size="sm" color="neutral" :icon="piIcon('angle-down')" aria-haspopup="true" />
      </UDropdownMenu>
    </div>
    <div class="iconBadgeItem">
      <UButton variant="ghost" color="neutral" @click="usersIconClick" aria-haspopup="true" style="padding: 5px">
        <icon-users />
      </UButton>
      <span v-if="!ls.userPanelIsVisible"  class="iconBadge iconBadgeUser bg-primary"  >{{ us.users.size }}</span>
    </div>

  </div>


</template>
<script setup lang="ts">
import { piIcon } from "@/ui/icons.ts";

import {useLocalStore} from "@/stores/localStore.ts";
import {useLayoutStore} from "@/room/layout/layoutStore.ts";
import Chats from "@/room/chat/chats.vue";
import Users from "@/room/users/users.vue";
import {useUsersStore} from "@/room/users/usersStore.ts";
import {useChatStore} from "@/room/chat/chatStore.ts";
import {usePanelStore} from "@/room/panelManager/panelStore.ts";
import {useSettingsStore} from "@/room/settings/settingsStore.ts";
import chatService from "@/room/chat/chatService.ts";
import {PanelType} from "@/model/messaging_pb.ts";
import {computed, ref} from "vue";
import { legacyMenuItems } from "@/ui/menu.ts";

import IconUsers from "@/assets/icon/iconUsers.vue";
import IconChat from "@/assets/icon/iconChat.vue";

const ls=useLayoutStore()
const localStore = useLocalStore();
const us = useUsersStore();
const t = useLocalStore().get;
const chatStore = useChatStore()
const panelStore = usePanelStore()

const settingStore = useSettingsStore()
let chatIconClick = function () {
  useChatStore().unReadMessage = 0;
  if (ls.id < 4) {

    ls.chatShow = !ls.chatShow;
    return;
  }
  if (ls.chatForceMobileShow && ls.id>3 && panelStore.activePanel==PanelType.Conference ){
    ls.chatForceMobileShow=false;
    return;
  }
  ls.drawer = !ls.drawer;
  ls.sidebarUsersShow = false;
  if (ls.drawer) {
    ls.sideBarShow = 1;
    ls.sidebarChatShow = true;
  } else {
    ls.sideBarShow = 0;
    ls.sidebarChatShow = false;
  }
};

let usersIconClick = function () {
  us.unShowNewUser = 0;

  if (ls.id < 4) {
    ls.usersShow = !ls.usersShow;
    return;
  }
  ls.drawer = !ls.drawer;
  ls.sidebarChatShow = false;
  if (ls.drawer) {
    ls.sideBarShow = 1;
    ls.sidebarUsersShow = true;
  } else {
    ls.sideBarShow = 0;
    ls.sidebarUsersShow = false;
  }
};

function selectUserForChat(id: string) {
  console.log(id)
  chatStore.isPrivate = true
  chatStore.toUserId = id
  chatService.openChatPanel();
}

function forceShowChatPanel() {
  ls.chatForceMobileShow=!ls.chatForceMobileShow;
  ls.sidebarChatShow = false;
}

const items = ref<any[]>([]);
const menuItems = computed(() => legacyMenuItems(items.value));

function onMenuOpen(value: boolean) {
  if (value) buildMenu();
}

const buildMenu = () => {
  items.value=[]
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

  if(chatStore.getPrivateChanel.length>0){

    let m= {
      label: t('send_private_chat'),
      items: []
    }
    chatStore.getPrivateChanel.forEach((a : any) => {
      let c ={
        label: a.userName,
        icon: 'pi pi-user',
        command: () => {
          selectUserForChat(a.userId)
        }
      }
      // @ts-ignore
      m.items.push(c);
    })

    items.value.push(m)
  }
};

</script>



<style scoped>
.iconBadgeItem {
  width: 35px;
  display: flex;
  justify-content: flex-end;
  flex-direction: row-reverse;
  align-items: center;
}
.iconBadge{
  border-radius: 8px;
  font-size: 10px;
  margin-top: -22px;
  /* margin-right: -5px; */

  padding: 0 2px;
  padding-top: 2px;
  z-index: 10;
  color: black;
  /* display: none; */
  position: fixed;
  /* right: 4px; */
}
.iconBadgeUser{
  margin-left: 0;
}
.iconBadgeChat{
  margin-left: -5px;
}
 [dir="rtl"] .iconBadgeChat{
    margin-right: -5px;
   margin-left: 0;
 }
</style>
