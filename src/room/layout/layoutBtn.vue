<template>

  <UDropdownMenu
      :items="menuItems"
      @update:open="onMenuOpen"
      :ui="{ content: 'w-56' }"
  >
    <template #content-top>
      <div class="permItem" style="padding: 10px">
        <USwitch v-model="ls.reverseLayout" id="reverseLayout" @click="reverseLayoutClick" style="font-size: 10px" />
        <label for="reverseLayout">  {{ t('bottom_up_arrangement') }} </label>
      </div>
      <div class="permItem" style="padding: 10px">
        <USwitch v-model="ls.topBarInBottom" id="toolbarInBottom" @click="topBarInBottomClick" style="font-size: 10px" />
        <label for="toolbarInBottom">  {{ t('toolbarInBottom') }} </label>
      </div>
    </template>

    <UButton variant="ghost" color="neutral" :icon="piIcon('th-large')" aria-haspopup="true" class="!w-8" />

    <template #item-trailing="{ item }">
      <UBadge v-if="item.code===ls.id" class="ms-auto" :label="item.badge ?? item.code" />
    </template>
  </UDropdownMenu>

</template>
<script setup>
import { piIcon } from "src/ui/icons";
import {computed, ref} from "vue";
import { legacyMenuItems } from "src/ui/menu";
import {useLayoutStore} from "./layoutStore.ts";
import {useLocalStore} from "src/stores/localStore.ts";
import layout from "src/room/layout/layout.ts";
import {TmpUser} from "src/room/webrtc/tmpUser.js";
// import {usePWbStore} from "src/room/whiteboard/wbStore.js";
// import wbUtils from "src/room/whiteboard/wbUtils.js";

const props = defineProps({ showReverseLayout: true });
const t= useLocalStore().get
const ls = useLayoutStore();
const items = ref([]);
const menuItems = computed(() => legacyMenuItems(items.value));

function onMenuOpen(value) {
  if (value) buildMenu();
}

const buildMenu = () => {
  items.value =[];
  ls.layout.forEach(item => {
    let m = {
      label: t('layout') + ' ' + item.id,
      icon: 'pi pi-cog',
      code: item.id,
      command: () => itemClick({ code: item.id }),
    }
    items.value.push(m)
  })
};

const itemClick = (item) => {
  console.log(item);
  if(usePWbStore().tmpDisable) return
  layout.setLayoutByID(item.code)
}

function reverseLayoutClick(){
  console.log(props.showReverseLayout)
  if(props.showReverseLayout === 'false') ls.reverseLayout = !ls.reverseLayout;
  wbUtils.addFakeResizeEffect()
}
function topBarInBottomClick(){
  console.log(props.showReverseLayout)
  if(props.showReverseLayout === 'false') ls.topBarInBottom = !ls.topBarInBottom;
  wbUtils.addFakeResizeEffect()
}

</script>


<style scoped>
.permItem {
  gap: 15px;
  display: flex;
  align-items: center;
  margin: 3px;
  border-bottom: 1px solid var(--ui-border);
}

</style>
