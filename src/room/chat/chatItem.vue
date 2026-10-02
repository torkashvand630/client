<template>
  <div v-if="!props.item"/>
  <div v-else :class="className">
    <div :id="'chatItem_bb' + props.item.ID" class="chat bg-elevated/40 rounded !p-1 ">



<!--      <UAvatar
          :text="props.item.UserName.slice(0, 2).toUpperCase()"
          size="xs"
          class="mt-0.5 shrink-0 chatAvatar"
          @click="selectItem( props.item?.ID , $event)"
      />-->
      <div>

        <div>
          <span class="chatItemFirstPart">

        <UButton v-if="us.perm.chat" size="sm" variant="ghost" color="warning"  aria-haspopup="true"
                 @click="selectItem( props.item?.ID , $event)" aria-controls="overlay_menu"
                 class=" !p-1">
           <UIcon name="solar:menu-dots-bold" class=" !mt-1 !mx-1 size-4"/>
        </UButton>

            <span @click="userManager.userClick(props.item.UserId || '')"
                  class="chatUserName">{{ props.item.UserName }}
            </span>
            <time v-if="chatStore.timestampsVisible" class="text-[11px] text-dimmed chatTime">{{ formatTime2(props.item.InsertTime) }}</time>
          </span>
          <div v-if="props.item.IsReply" class="mt-1 ms-1.5 flex w-full items-center gap-1 truncate rounded   border-s-2 border-primary/30 bg-elevated/10 px-1.5 mb-1 py-0.5 text-left text-[11px] text-muted hover:bg-elevated">
            <UIcon name="i-lucide-reply" class="size-3 shrink-0" />
            <span> {{ props.item.ReplyUser }} : </span>
            <span>
               {{ props.item.ReplyText }}
            </span>

          </div>
          <div style="display: flex;align-items: center">
            <UBadge v-if="chatStore.newChatId===props.item.ID" :label="t('new')"
                    class="!text-xs !font-thin !p-0 !px-0.5"></UBadge>
            <UBadge v-if="chatStore.pinChatId===props.item.ID" label="pin"
                    class="!text-xs !font-thin !p-0 !px-0.5"></UBadge>
            <p class="chatText"> {{ props.item?.Text }}</p>
          </div>
          <reaction-panel v-if="chatStore.reactionList.get(props.item.ID)" :item="props.item" style="padding-inline-start: 9px" />
        </div>
      </div>




    </div>
  </div>

</template>

<script setup lang="ts">
import {piIcon} from "src/ui/icons";
//import {Chat, ChatMessage, ChatMessageType, Participant} from 'src/model/model_pb';
import {type Chat, ChatSchema} from 'src/model/model_pb';
import {useChatStore} from 'src/room/chat/chatStore.ts';
import {useUsersStore} from 'src/room/users/usersStore.ts';
import userManager from 'src/room/users/userManager.ts';
import {useLocalStore} from "src/stores/localStore.ts";
import ReactionPanel from "src/room/chat/reactionPanel.vue";
import {create, fromBinary, toBinary, toJson} from "@bufbuild/protobuf";
import {formatTime2} from "@/room/utils/format.ts";

const chatStore = useChatStore();
const t = useLocalStore().get;
const us = useUsersStore();
//const props = defineProps({item: create(ChatSchema ,{})});
const props = defineProps({item: {} as Chat});
let className = 'chatItem'
if (props.item?.ID == chatStore.pinChatId) {
  className = className + ' chatPinItem'
}
if (props.item?.UserId == us.me.id) className = className + ' myChatItem'
//const item = props.item;
//console.log(item);

const selectItem = function (id: string | undefined, event: Event) {
  console.log(id);
  console.log(event);
  if (!id) return;

  let list = chatStore.getActiveChats
  let item = list.get(id)
  if (!item) return;

  let clone = Object.assign({}, item);
  if (!clone) return;
  chatStore.replyText = '';
  chatStore.current = item;
  chatStore.currentClone = clone;
  console.log(clone);
  chatStore.tab = 'reply';
  chatStore.menuRef.toggle(event);
};
</script>


<style>
.chatItem {

}


.chatItemFirstPart {
  margin-bottom: 0px;
  gap: 4px;
  display: flex;
  position: relative;
  align-items: center;
  flex-direction: row;
  align-content: center;
}

.chatItemDropDownIcon {
  max-width: 25px;
  margin-top: 4px;
  color: var(--ui-info);
  /* margin-inline-end: 7px;*/

  /*padding: 0;
  margin: 0;
  padding-top: 10px;*/
}

.chatAvatar {
  /*background-color: var(--ui-color-primary-800);*/
  background-color: var(--ui-color-neutral-300);
  padding: 3px;
}
.dark .chatAvatar {
  background-color: var(--ui-color-neutral-700);
}

</style>
