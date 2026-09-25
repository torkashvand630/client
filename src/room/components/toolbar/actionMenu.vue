<template>
  <UPopover
      v-model:open="open"
      :content="{ side: layoutStore.topBarInBottom ? 'top' : 'bottom', align: 'end', sideOffset: 5 }"
      :ui="{ content: 'w-64 max-w-[95vw] z-51' }"
  >
    <UButton variant="ghost" color="neutral" :icon="piIcon('ellipsis-v')" aria-haspopup="true" class="rounded-full" />

    <template #content>
      <div :class="'BottomBarMenu_'+ layoutStore.topBarInBottom">
        <div style="padding: 4px;margin-bottom: 0" class="!mb-0">
          <div class="actionPanel">
            <!--          <raise-hand />-->
            <config-btn />
<!--            <layout-btn show-reverse-layout="false" />-->
            <user-raction />
            <select-lang />
            <full-screen-btn />
            <volume-btn />
          </div>
          <USeparator class="!m-0 !mt-2" />
        </div>

        <div class="actionPanelInfo">
          <div style="padding: 10px">
            <div>
              <span>{{ t('meet_title') }} : </span>
              {{ settingStore.meetName }}
            </div>
            <div style="padding-top: 10px">
              <span>{{ t('meet_id') }} : </span> {{ settingStore.meetID }}
            </div>
          </div>

          <div style="padding: 10px">
            <div>
              <span>{{ t('user_name') }} : </span>
              {{ useUsersStore().me.name }}
            </div>
            <div style="padding-top: 10px">
              <span>{{ t('role') }} : </span>
              {{ useUsersStore().me.role === 1 ? t('admin') : t('participant') }}
            </div>
          </div>
        </div>

        <USeparator class="!my-1" />

        <div class="p-2">
          <UButton color="neutral" variant="ghost" @click="onExitClick">
            <UIcon :name="icons.logOut" class="size-5 text-orange-500" />
            <span class="text-orange-500 !text-xs">{{ t('exit') }}</span>
          </UButton>
        </div>
      </div>
    </template>
  </UPopover>
</template>
<script setup>
import { piIcon, icons } from "@/ui/icons.js";
import {ref} from "vue";

import {useLocalStore} from "@/stores/localStore.ts";

import LayoutBtn from "@/room/layout/layoutBtn.vue";
import SelectLang from "@/ui/selectLang.vue";
import FullScreenBtn from "@/room/components/fullScreen/fullScreenBtn.vue";
import ConfigBtn from "@/components/configBtn.vue";
import VolumeBtn from "@/room/components/toolbar/volumeBtn.vue";
import RaiseHand from "@/room/components/toolbar/raiseHand/raiseHand.vue";
import {useSettingsStore} from "@/room/settings/settingsStore.ts";
import {useControlStore} from "@/room/control/controlStore.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import {useLayoutStore} from "@/room/layout/layoutStore.ts";
import IconLogout from "@/assets/icon/iconLogout.vue";
import UserRaction from "@/room/components/toolbar/userReaction/userRaction.vue";
import {useUiLayout} from "stores/useUiLayout.js";
//import wbUtils from "src/room/whiteboard/wbUtils.js";
const {
  isDarkMode,
  darkness,
  toggleDarkness
} = useUiLayout();
const t= useLocalStore().get
const settingStore = useSettingsStore();
const layoutStore = useLayoutStore();

const open = ref(false);

const onExitClick = function () {
  console.log('exit');
  settingStore.title = t('Logout');
  settingStore.activeTab = 'control';
  settingStore.rDrawer = true;
  useControlStore().endMeetConfirm = false;
  open.value = false;
};

</script>


<style scoped>
.actionPanel{
  display: flex;
  justify-content: center;
  align-content: center;
  align-items: center;
  gap: 3px;
}
.actionPanelInfo{
  color: var(--ui-text-muted);
}
</style>
