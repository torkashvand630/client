<template>

  <div class="box">
    <div class="boxHeader" v-if="!us.me.IsRecorder" style="padding: 4px">
      <span>{{ t('users') }} ({{ us.users.size }})</span>
      <div>
        <UButton v-if="us.me.role" color="neutral" variant="ghost" @click="userSettingClick">
          <UIcon name="lucide:settings-2" class="size-[16px]"/>
        </UButton>

        <pod-menu :pod="pod" :zone="zone"/>
      </div>

    </div>
    <div class="boxBody" style="padding: 5px 0">
      <div ref="scrollRef" class="autoscroll pod-scroll" @scroll="onScroll">
        <div class="autoscrollInto">
          <div style="display: flex;flex-direction: column">
            <div v-for="[a, b] in us.users" :key="a" class="userItem"
                 :style=" b.role ? 'order:'+ b.JoinTime : 'order:' + (2  * Number(b.JoinTime )) ">

            <span>
                <UIcon v-if="!b.raiseHand" name="lucide:user"
                       :class="['size-[18px]', b.role ? 'text-orange-500' : '']"/>
                 <icon-hand v-else width="18" height="18" style="color: #3b82f6"/>
            </span>

              <UDropdownMenu
                  v-if="us.me.role || us.perm.chat"
                  :items="menuItems"
                  @update:open="(v: boolean) => v && selectItem(b as Participant)"
                  :ui="{ content: 'w-56 z-51' }"
              >
            <span class="userItemDropDownIcon ripple-box">
                <UIcon name="solar:menu-dots-bold" class="pc !mt-1 !mx-1 size-4"/>
            </span>
              </UDropdownMenu>


              <span :class="'userItemName IsRecorder_' + b.IsRecorder ">
            {{ b.name }}
            <span v-if="a==us.me.id" class="mx-0.5">({{ t('you') }})</span>
             <span v-if="b.reaction>0" class="!ms-1">
                <user-reaction-icon :size="16" :reaction="b.reaction" color="orange"/>
             </span>
          </span>
              <div style="height: 15px;" class="flex items-center">
                <UIcon v-if="b.permission?.audio" :name="micIcon" class="userItemPermIcon" :id="'userItemMic-'+a"/>
                <UIcon v-if="b.permission?.video" :name="videoIcon" class="userItemPermIcon"/>
                <UIcon v-if="b.permission?.board" :name="pencilIcon" class="userItemPermIcon"/>
              </div>
              <!--          <span v-if="b.raiseHand" class="!ms-1" >-->
              <!--            <icon-hand  width="18" height="18"  />-->
              <!--          </span>-->

            </div>
          </div>

          <UButton
              v-show="showScrollTop"
              class="usersScrollTop rounded-full"
              color="neutral"
              variant="solid"
              size="sm"
              :icon="piIcon('arrow-up')"
              @click="scrollToTop"
          />
        </div>
      </div>
    </div>
  </div>
  <show-permission/>
</template>
<script setup lang="ts">
import {useUsersStore} from 'src/room/users/usersStore';
import {useLocalStore} from 'src/stores/localStore';
import userManager from 'src/room/users/userManager.ts';
import type {Participant} from 'src/model/model_pb';
import {useUserManagerStore} from 'src/room/users/userManagerStore';
import {useSettingsStore} from 'src/room/settings/settingsStore';
import {computed, reactive, ref} from 'vue';
import {piIcon, icons} from "src/ui/icons";
import {legacyMenuItems} from "src/ui/menu";
//import PermissionService from 'src/room/users/permissionService';
import chatService from "src/room/chat/chatService.ts";
import IconHand from "src/assets/icon/iconHand.vue";
//import {PanelType} from "src/model/messaging_pb.ts";
import ShowPermission from "src/room/users/showPermission.vue";
import UserReactionIcon from "@/room/components/toolbar/userReaction/userReactionIcon.vue";
import type {PodInstance, PodZone} from "@/room/types/pod.ts";
import IconArrow from "@/assets/icon/iconArrow.vue";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import PodMenu from "@/room/components/podMenu.vue";

const micIcon = piIcon('microphone', 14);
const videoIcon = piIcon('video', 14);
const pencilIcon = piIcon('pencil', 14);

const layout = useLayoutMStore();
//import FilesTable from 'src/room/file/filesTable.vue';
//import permissionService from 'src/room/users/permissionService';
//import ShowPermission from 'src/room/users/showPermission.vue';
//import ChatAction from 'src/room/chat/chatAction.vue';
//import UserMenu from 'src/room/users/userMenu.vue';
//import UserManager from "src/room/users/userManager.vue";
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
}>();
console.log(props);
const us = useUsersStore();
const managerStore = useUserManagerStore();
const t = useLocalStore().get;
const items = ref<any[]>([]);
const menuItems = computed(() => legacyMenuItems(items.value));

/* ------------- scroll handling (replaces ScrollPanel / ScrollTop) ------------- */
const scrollRef = ref<HTMLElement | null>(null);
const showScrollTop = ref(false);

function onScroll() {
  const el = scrollRef.value;
  if (!el) return;
  showScrollTop.value = el.scrollTop > 100;
}

function scrollToTop() {
  scrollRef.value?.scrollTo({top: 0, behavior: 'smooth'});
}

const selectItem2 = function (b: Participant) {
  console.log('selectItem2', b);
}
const selectItem = function (p: Participant) {

  console.log(p.name);
  us.selected = p
  //us.targetEl = '#userItem_' + item.id;
  managerStore.permissionModel.userID = p.id
  let m = [{
    label: p.name,
    items: [
      {
        label: t('send_private_chat'),
        icon: 'pi pi-comments',
        command: () => {
          chatService.switchPrivateOrPublic(true)
        }
      }
    ]
  }]

  if (us.me.role) {
    m[0].items.push({
      label: t('permissions'),
      icon: 'pi pi-sliders-h',
      command: () => {
        openUserModal('permissions')
      }
    })
    m[0].items.push({
      label: t('userManagement'),
      icon: 'pi pi-ban',
      command: () => {
        openUserModal('userManagement')
      }
    })
  }

  items.value = m
}

function openUserModal(activeTab: string) {
  if (!us.me.role) return;
  let p = us.selected
  if (!p) return;

  useSettingsStore().drawer = false;
  useSettingsStore().title = t('userPermissionTitle') + p.name;
  useSettingsStore().activeTab = 'userManager';
  useSettingsStore().rDrawer = true;
  managerStore.blockUserToggleBtn = false;
  managerStore.tab.value = activeTab;
  console.log(p);
  let permissionModel = managerStore.permissionModel;

  permissionModel.userID = p.id;
  permissionModel.currentUserRole = p.role;
  // permissionModel.title = t('userPermissionTitle') + p.name
  permissionModel.type = 'user';
  let clone = Object.assign({}, p.permission);
  if (!clone) return;

  permissionModel.per = clone;
}

function userSettingClick() {
  if (!us.me.role) return;
  useSettingsStore().drawer = false;
  useSettingsStore().title = t('DefaultPermission');
  useSettingsStore().activeTab = 'userManager';
  useSettingsStore().rDrawer = true;
  managerStore.tab.value = 'permissions';
  let permissionModel = managerStore.permissionModel;
  permissionModel.userID = '';
  // permissionModel.title = t('DefaultPermission')
  permissionModel.type = 'default';
  let per = userManager.DefaultPermission;
  if (!per) return;
  let clone = Object.assign({}, per);
  if (!clone) return;
  permissionModel.per = clone;
}
</script>


<style scoped>
.userItemIcon {
  font-size: 10px;
  margin: 0;
  padding: 0;
  width: 16px;
  height: 16px;
  padding-block-start: 0px;
  padding-inline-start: 0px;
}

.userItemPermIcon {
  margin: 0 3px;
  opacity: 0.2;
}

.red {
  color: red;
}

.userItemDropDownIcon {
  margin: 0;
  padding: 0 5px;
  height: 22px;

  padding-block-start: 0px;
  padding-inline-start: 0px;
  cursor: pointer;
  border-radius: 6px;
}

.userItemDropDownIcon:hover {
  background-color: var(--ui-color-neutral-200);
}

.dark .userItemDropDownIcon:hover {
  background-color: var(--ui-color-neutral-700);
}

.usersScroll {
  position: relative;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
}

.usersScrollTop {
  position: sticky;
  bottom: 10px;
  inset-inline-start: calc(100% - 45px);
  z-index: 5;
}

.userItemName {
  display: flex;
  margin: 0;
  width: 50%;
  /*min-width: 100px;*/
  /*max-width: 100px!important;*/
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
  max-width: 180px;
  color: var(--ui-text-muted);
}

.userItem {
  display: flex;
  align-items: center;
  padding: 3px 7px !important;
  gap: 6px;
  max-height: 35px;
  overflow: hidden;
}

.userItemName.IsRecorder_true {
  color: orangered !important;
}

.userList {
  height: 100%;
  padding-top: 5px;
}
</style>
