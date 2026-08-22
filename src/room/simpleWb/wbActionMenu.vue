<script setup >

import {ref} from "vue";
import {useLocalStore} from "src/stores/localStore.ts";
import {useSimpleWbStore} from "src/room/simpleWb/simpleWbStore.ts";
//import hhh from "zzzzz/blocksuite/helper/hhh.ts";
//import manager from "src/room/whiteboard/manager.ts";
import fullscreen from "@/room/components/fullScreen/fullscreen.ts";
import IconMax from "src/assets/icon/iconMax.vue";
import {useUsersStore} from "src/room/users/usersStore.ts";
//import wbViewport from "src/room/wbBridge/wbViewport.js";
import { icons } from "src/ui/icons";

const us=useUsersStore();
const t = useLocalStore().get;
const wbStore = useSimpleWbStore();

/**
 * Nuxt UI popovers are state driven, so the open flag lives here instead of the
 * imperative `menu.value.toggle(event)` PrimeVue's `Menu` used to expose.
 */
const open = ref(false);

function onOpenChange(value) {
  // The whole menu is meaningless while the board is temporarily disabled.
  open.value = wbStore.tmpDisable ? false : value;
}

function syncOtherViewportWithMe() {
 // wbStore.syncOtherViewportWithMe = !wbStore.syncOtherViewportWithMe;
  if(!wbStore.syncOtherViewportWithMe){
    //wbViewport.forceSendViewport()
  }
}
async function syncMyViewportWithEditor() {
  console.log("syncMyViewportWithEditor");

  //manager.setViewport(1);
}

</script>

<template>

  <UPopover
      :open="open"
      :content="{ side: 'bottom', align: 'end', sideOffset: 4 }"
      :ui="{ content: 'w-64 max-w-[95vw]' }"
      @update:open="onOpenChange"
  >
    <UButton
        color="neutral"
        variant="ghost"
        square
        class="rounded-full"
        :icon="icons.moreVertical"
        :disabled="wbStore.tmpDisable"
        aria-haspopup="true"
        aria-label="whiteboard menu"
    />

    <template #content>
      <div v-if="!wbStore.tmpDisable" id="overlay_menu_wb" style="padding: 4px;margin-bottom: 0" class="!mb-0">
        <div  class="actionPanel" style="margin-bottom: 10px">
          <div v-if="!wbStore.loadError && !wbStore.tmpDisable"   style="padding: 10px;display: flex;align-items: center ; gap: 7px ">
            <USwitch v-model="wbStore.syncMyViewportWithEditor" id="syncMyViewportWithEditor"  style="font-size: 10px"
                     @click="syncMyViewportWithEditor"   />
            <label for="syncMyViewportWithEditor"> {{ t('syncMyViewportWithEditor') }} </label>

          </div>
          <div v-if="us.perm.board && !wbStore.loadError && !wbStore.tmpDisable"   style="padding: 10px;display: flex;align-items: center ; gap: 7px ">
            <USwitch v-model="wbStore.syncOtherViewportWithMe" id="syncOtherViewportWithMe"  style="font-size: 10px"
                     @click="syncOtherViewportWithMe"   />
            <label for="syncOtherViewportWithMe"> {{ t('syncOtherViewportWithMe') }} </label>

          </div>
        </div>
<!--        <UButton  @click="manager.exportPng()"   size="sm"-->
<!--                   :label="t('exportPng')"-->
<!--                 color="neutral" variant="subtle" block-->
<!--                :disabled="wbStore.tmpDisable || wbStore.tmpDisableExportPng"-->
<!--                :icon="piIcon('download')" >-->
<!--        </UButton>-->
      </div>
    </template>
  </UPopover>
</template>

<style scoped>

</style>
