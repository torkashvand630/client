<template>


  <template v-if="layout.width > 1200">
    <div class="topbar-brand">
      <select-lang />
      <user-raction />
<!--      <layout-btn show-reverse-layout="true" />-->
<!--      <raise-hand />-->
      <volume-btn />
      <full-screen-btn />
      <config-btn />
    </div>
  </template>
<!--  <div class="toolbarMainBtn">

    <template v-if="layout.width > 900">
      <UTooltip v-if="us.perm.board " :text="t('ProfessionalWhiteboard')"><UButton color="neutral" variant="soft" size="sm" @click="panelManager.onProfessionalWhiteboardIconClick()" aria-haspopup="true" class="!p-1">
        <UIcon :name="icons.pencilEdit" :class="['size-[22px]', ps.activePanel===PanelType.WB ? 'pc' : '']" />
      </UButton></UTooltip>

      <UTooltip v-if="us.me.role" :text="t('conference')"><UButton color="neutral" variant="soft" @click="panelManager.onConferenceIconClick()" aria-haspopup="true" class="!p-1">
        <UIcon :name="icons.computerUser" :class="['size-[22px]', ps.activePanel===PanelType.Conference ? 'pc' : '']" />
      </UButton></UTooltip>

      <UTooltip :text="t('file_management')"><UButton color="neutral" variant="soft" @click="fileIconClick" aria-haspopup="true" class="!p-1">
        <UIcon :name="icons.cloudUpload" class="size-[22px]" />
      </UButton></UTooltip>

      <UTooltip v-if="useOfficeFileStore().officeFileDto.enable" :text="t('office_file_management')"><UButton color="neutral" variant="soft" @click="officeFileIconClick" aria-haspopup="true" class="!p-1">
        <UIcon :name="icons.files" :class="['size-[22px]', ps.activePanel===PanelType.Office ? 'pc' : '']" />
      </UButton></UTooltip>

      <UTooltip v-if="useDiagramStore().model.enable && us.me.role" :text="t('diagram')"><UButton color="neutral" variant="soft" @click="panelManager.onDiagramIconClick()" aria-haspopup="true" class="!p-1">
        <UIcon :name="icons.diagram" :class="['size-[22px]', ps.activePanel===PanelType.Diagram ? 'pc' : '']" />
      </UButton></UTooltip>

      <UTooltip v-if="us.perm.player" :text="t('mediaPlayer')"><UButton color="neutral" variant="soft" style="padding: 5px" @click="playerIconClick">
        <UIcon :name="icons.playSquare" :class="['size-[22px]', ps.activePanel===PanelType.Player ? 'pc' : '']" />
      </UButton></UTooltip>

      <UTooltip :text="t('quiz')"><UButton color="neutral" variant="soft" @click="quiz.iconClick()" aria-haspopup="true" class="!p-1">
        <UIcon :name="icons.helpSquare" class="size-[22px]" />
      </UButton></UTooltip>

      <UTooltip v-if="us.me.role && useRecordStore().model.Enable" :text="t('recordAndStream')"><UButton color="neutral" variant="soft" style=" padding: 4px" @click="recordIconClick">
        <icon-record :style="useRecordStore().model.IsActive ? 'color:hotpink' : ''" />
      </UButton></UTooltip>

    </template>
    <template v-else>
      <UDropdownMenu
          :items="menuItems"
          @update:open="onMenuOpen"
          :content="{ side: layoutStore.topBarInBottom ? 'top' : 'bottom', align: 'start', sideOffset: 6 }"
      >
        <UButton variant="ghost" size="sm" color="neutral" :icon="piIcon('bars')" aria-haspopup="true" />
      </UDropdownMenu>
    </template>
  </div>-->


</template>

<script setup lang="ts">
import { piIcon, icons } from "@/ui/icons.ts";
//import SelectLang from 'components/SelectLang.vue';
import {useLayoutStore} from '@/room/layout/layoutStore.ts';
// import raiseHand from 'src/room/component/raiseHand/raiseHand.vue';
import {useUsersStore} from '@/room/users/usersStore.ts';
import {usePanelStore} from '@/room/panelManager/panelStore.ts';
import {useLocalStore} from '@/stores/localStore.ts';
import {useSettingsStore} from '@/room/settings/settingsStore.ts';
import panelManager from '@/room/panelManager/panelManager.ts';
import {PanelType} from '@/model/messaging_pb.ts';
import {useOfficeFileStore} from '@/room/file/office/officeFileStore.ts';
import quiz from "@/room/quiz/quiz.ts";
import {computed, ref} from "vue";
import { legacyMenuItems } from "@/ui/menu.ts";
import chatService from "@/room/chat/chatService.ts";
import {useFileStore} from "@/room/file/file/fileStore.ts";
import RaiseHand from "@/room/components/toolbar/raiseHand/raiseHand.vue";
import SelectLang from "@/ui/selectLang.vue";
import LayoutBtn from "@/room/layout/layoutBtn.vue";
import EndMeetBtn from "@/room/components/toolbar/endMeetBtn.vue";
import FullScreenBtn from "@/room/components/fullScreen/fullScreenBtn.vue";
import VolumeBtn from "@/room/components/toolbar/volumeBtn.vue";
import ConfigBtn from "@/components/configBtn.vue";

import IconRecord from "@/assets/icon/iconRecord.vue";

import UserRaction from "@/room/components/toolbar/userReaction/userRaction.vue";
import {useRecordStore} from "@/room/record/recordStore.ts";
import {useDiagramStore} from "@/room/diagram/diagramStore.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import {useRoom} from "@/room/composables/useRoom.ts";
const {us , layout} = useRoom()


const ps=usePanelStore();
//const us = useUsersStore();
const layoutStore = useLayoutStore();
const t = useLocalStore().get;
const settingStore = useSettingsStore();
const items = ref<any[]>([]);
const menuItems = computed(() => legacyMenuItems(items.value));

function onMenuOpen(value: boolean) {
  if (value) buildMenu();
}

const buildMenu = () => {
  items.value = []
  if (us.me.role) {
    items.value.push({
      label: t('conference'),
      icon: 'pi pi-desktop',
      command: () => {
        panelManager.onConferenceIconClick()
      }
    });
  }
  if (us.perm.board) {
    items.value.push({
      separator: true
    })
    items.value.push({
      label: t('ProfessionalWhiteboard'),
      icon: 'pi pi-pen-to-square',
      command: () => {
        panelManager.onProfessionalWhiteboardIconClick()
      }
    });
  }

      items.value.push({
        separator: true
      })
      items.value.push({
        label: t('file_management'),
        icon: 'pi pi-cloud-upload',
        command: () => { fileIconClick() }
      });

  if (us.me.role) {
    items.value.push({
      separator: true
    })
    items.value.push({
      label: t('office_file_management'),
      icon: 'pi pi-file-word',
      command: () => { officeFileIconClick() }
    });
  }

  if (us.perm.player) {
    items.value.push({
      separator: true
    })
    items.value.push({
      label: t('mediaPlayer'),
      icon: 'pi pi-play-circle',
      command: () => { playerIconClick() }
    });
  }

  if (us.me.role) {
    items.value.push({
      separator: true
    })
    items.value.push({
      label: t('diagram'),
      icon: 'pi pi-share-alt',
      command: () => { panelManager.onDiagramIconClick()}
    });
  }

  items.value.push({
    separator: true
  })
  items.value.push({
    label: t('quiz'),
    icon: 'pi pi-question',
    command: () => { quiz.iconClick() }
  });

  if (us.me.role && useRecordStore().model.Enable) {
    items.value.push({
      separator: true
    })
    items.value.push({
      label: t('recordAndStream'),
      icon: 'pi pi-circle-fill',
      command: () => { recordIconClick() }
    });
  }
};


let fileIconClick = function () {
  useFileStore().tab.value = 'list';
  settingStore.activeTab = 'file';
  settingStore.rDrawer = true;
  settingStore.title = t('file_management');
};
let recordIconClick = function () {
  // useFileStore().tab = 'list';
  settingStore.activeTab = 'record';
  settingStore.rDrawer = true;
  settingStore.title = t('recordAndStream');
};
let desktopStreamIconClick = function () {
  // useFileStore().tab = 'list';

  //panelStore.activePanel='Whiteboard'
  if (us.me.role === 0) return;
  settingStore.activeTab = 'desktopStream';
  settingStore.rDrawer = true;
  settingStore.title = t('desktopStream');
};
let officeFileIconClick = function () {
  useOfficeFileStore().tab.value = 'list';
  settingStore.activeTab = 'office';
  settingStore.rDrawer = true;
  settingStore.title = t('office_file_management');
};

let playerIconClick = function () {
  settingStore.activeTab = 'player';
  settingStore.rDrawer = true;
  settingStore.title = t('mediaPlayer');
};

</script>

<style>

.toolbarMainBtn {
  display: flex;
  gap: 6px;
}
.topbar-brand button{
  padding: 4px!important;
}
</style>
