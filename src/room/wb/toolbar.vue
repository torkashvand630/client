<template>


  <!--       <div v-if="useJoinStore().connectionState.wsConnected">-->
  <div style="flex-grow: 1 !important;"></div>
  <UButton v-if="  us.perm.board"
           color="neutral" variant="ghost" size="sm"
           :disabled="!us.perm.board || wbStore.tmpDisable || wbStore.pageSelected < 2"
           @click="wbService.prevPage()"
           icon="lucide:chevron-left"
           class="!w-6 wPageNave"/>

  <!--   <USelect size="sm" v-model="wbStore.pageSelected" :items="wbStore.getPageList"
             class="style-control"
             :disabled="!us.perm.board || wbStore.tmpDisable"   placeholder="codecOption"
             @update:model-value="pageSelect()"
    /> -->

  <USelect size="sm" v-model="wbStore.pageSelected" :items="wbStore.getPageList"
           class="w-14" arrow="false"
           variant="soft"
           portal="#wbBox"
           :disabled="!us.perm.board || wbStore.tmpDisable"
           @update:model-value="pageSelect()"
           :ui="{ content: 'z-20' }"
  />

  <UButton v-if="us.perm.board"
           color="neutral" variant="ghost" size="sm"
           :disabled="!us.perm.board || wbStore.tmpDisable ||  (wbStore.pageSelected >= wbStore.activeFile.pageCount)"
           @click="wbService.nextPage()"
           icon="lucide:chevron-right"
           class="!w-6 wPageNave"/>

  <UTooltip v-if="us.perm.board && !wbStore.loadError" :text="t('edit')" :content="{ side: 'bottom' }"  >
    <UButton :disabled="wbStore.tmpDisable"
             :variant="wbStore.manualEdit ? 'soft' : 'ghost'"
             :color="wbStore.manualEdit ? 'primary' : 'neutral'" size="sm"
             icon="lucide:square-pen" @click="manualEditClick"
             class="!w-8 ms-1"/>
  </UTooltip>



  <UTooltip v-if="us.perm.board" :text="t('file_management')" :content="{ side: 'bottom' }">
    <UButton size="sm"
             color="neutral" variant="ghost"
             icon="lucide:upload" @click="fileIconClick"/>
  </UTooltip>

  <UTooltip v-if="us.perm.board" :text="t('syncOtherViewportWithMe')" :content="{ side: 'bottom' }">
    <UButton   square
               :variant="wbStore.viewportOwner==us.me.id ? 'soft' : 'ghost'"
               :color="wbStore.viewportOwner==us.me.id ? 'primary' : 'neutral'"
               icon="lucide:radio" @click="viewportService.changeViewportOwnerBtnClick()"/>
  </UTooltip>
  <UTooltip  v-if="wbStore.viewportOwner != '' && wbStore.viewportOwner != us.me.id "   :text="t('syncMyViewportWithEditor')" :content="{ side: 'bottom' }">
    <UButton   square
               variant="ghost"
               :color="wbStore.syncMyViewportWithEditor ? 'primary' : 'neutral'"
               icon="lucide:locate" @click="viewportService.syncMyViewportBtnClick()"/>
  </UTooltip>

  <!--         &lt;!&ndash; Reset confirmation is a UModal now: Nuxt UI has no ConfirmPopup. &ndash;&gt;-->
  <!--         <UTooltip v-if="us.perm.board" :text="t('resetThisPage')" :content="{ side: 'bottom' }">-->
  <!--           <UButton @click="resetConfirm($event)"   size="sm"-->
  <!--                 color="neutral" variant="ghost"-->
  <!--                 :disabled="wbStore.tmpDisable"-->
  <!--                 :icon="icons.trash" />-->
  <!--         </UTooltip>-->

  <!--       </div>-->
  <!--      <div style="flex-grow: 1 !important;"></div>-->

  <!--      <wb-action-menu />-->
  <div style="flex-grow: 1 !important;"></div>
  <UTooltip :text="t('full_screen')" :content="{ side: 'bottom' }">
    <UButton color="neutral" variant="ghost"
             size="sm"
             icon="lucide:maximize"
             @click="fullscreen.toggle('wbBox')">


    </UButton>
  </UTooltip>
  <toolbar-extra/>

  <!-- Replaces PrimeVue's `ConfirmPopup` / `confirm.require()` for the
       "reset this page" flow. -->
  <UModal v-model:open="resetOpen" :title="t('resetThisPage')">
    <template #body>
      <p>{{ t('AreYouSure') }}</p>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton color="neutral" variant="outline" :label="t('cancel')" @click="resetOpen = false"/>
        <UButton color="error" :label="t('resetThisPage')" @click="resetAccept"/>
      </div>
    </template>
  </UModal>


</template>

<script setup lang="ts">
import {ref} from "vue";
//import {useJoinStore} from "src/room/join/joinStore.ts";
import {useSimpleWbStore} from "src/room/wb/simpleWbStore.ts";
import {useSettingsStore} from "src/room/settings/settingsStore.ts";
import {useUsersStore} from "src/room/users/usersStore.ts";
import {useLocalStore} from "src/stores/localStore.ts";
// import pwaService from "src/room/whiteboard/pwaService.ts";
// import manager from "src/room/whiteboard/manager.ts";
import {useFileStore} from "@/room/file/file/fileStore.ts";
import fullscreen from "@/room/components/fullScreen/fullscreen.ts";
import IconMax from "src/assets/icon/iconMax.vue";
import {icons} from "src/ui/icons";
import {useToast} from "@nuxt/ui/composables/useToast";
//import hhh from "zzzzz/blocksuite/helper/hhh.ts";
import WbActionMenu from "src/room/simpleWb/wbActionMenu.vue";
import {wbService} from "@/room/wb/wbService.ts";
import {getPod} from "@/room/layout/podRegistry.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import ToolbarExtra from "@/room/wb/components/toolbarExtra.vue";
import {viewportService} from "@/room/wb/viewportService.ts";

const toast = useToast();
const t = useLocalStore().get;
const wbStore = useSimpleWbStore();
const settingStore = useSettingsStore();
const us = useUsersStore();

function manualEditClick() {
  if (wbStore.tmpDisable) {
    return
  }
  wbService.onEditBtnClick()
  // wbStore.visibleReadOnlyBiSizeMessage=true;
  // wbStore.manualEdit = !wbStore.manualEdit;
  // wbService.setReadOnly();
  //manager.setReadOnly();
}

let fileIconClick = function () {
  const pod = getPod('files')
  useLayoutMStore().addMobilePod(pod)
 /* useFileStore().tab.value = 'list';
  settingStore.activeTab = 'file';
  settingStore.rDrawer = true;
  settingStore.title = t('file_management');*/
};

const pageSelect = function () {
  let p = wbStore.pageSelected;
  console.log(p);
  wbService.goToPage(p);
  //console.log(optionsModel.value)
  // fileService.sendSelectFilePage(wboard.fileID, parseInt(wbStore.pageSelected) - 1, 'pageSelect')
};

/**
 * Nuxt UI has no imperative confirm service, so the dialog is a plain
 * `UModal` driven by this flag instead of `confirm.require({ ... })`.
 */
const resetOpen = ref(false);

const resetConfirm = (event: Event) => {
  console.log("reset confirm event", event);
  resetOpen.value = true;
};

const resetAccept = () => {
  resetOpen.value = false;
  //pwaService.sendResetPage()
};

</script>


<style scoped>
[dir='rtl'] .wPageNave {
  rotate: 180deg;
}

.wbToolbar {
  padding: 0 4px;
  display: flex;
  align-content: center;
  justify-content: center;
  align-items: center;
  width: 100%;
}

</style>
