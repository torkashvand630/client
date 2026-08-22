<script setup lang="ts">
import { piIcon } from "src/ui/icons";
import { computed, ref } from "vue";
import { legacyMenuItems, type LegacyMenuItem } from "src/ui/menu";
import IconArrow from "@/assets/icon/iconArrow.vue";
import type {PodInstance} from "@/room/types/pod.js";
import type {PodZone} from "@/room/types/pod.js";
import podsMenu from "@/room/plugins/podsMenu.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";

const User = piIcon('user');
const Times = piIcon('times');
const CreditCard = piIcon('credit-card');
const Blank = piIcon('blank');

const ls = useLayoutMStore();
const props = defineProps<{
  pod: PodInstance;
  zone: PodZone;
  // list: any[];
}>();

const items = ref<any[]>([]);
const menuItems = computed(() => legacyMenuItems(items.value));

function onMenuOpen(value: boolean) {
  if (value) buildMenu();
}

const buildMenu = () => {
  const pod = props.pod;
  const zone = props.zone;
  items.value = []

  if (zone == "main") {
    let item: LegacyMenuItem = {
      label: 'Main Stage',
      color: 'red',
      icon: User,

    }
    items.value.push(item)
  }


  const list = podsMenu.getMenu(props.pod, props.zone);
  list.forEach((item) => {
    items.value.push(item)
  })


  if (zone != "main") {
    let item: LegacyMenuItem = {
      label: 'select as Main Stage',
      color: 'red',
      icon: User,
      command: () => {
        ls.setMainPod(props.pod)
      }
    }
    items.value.push(item)

    item = {
      label: 'close this pod',
      color: 'red',
      icon: Times,
      class: 'text-red-500! dark:text-red-400!',
      command: () => {
        if (zone == 'drawer') {
          ls.drawer = false;
          ls.mobilePod = null;
        } else ls.closePod(props.pod.type, props.zone)
      }
    }
    if (zone === "stage") {
      let item: LegacyMenuItem = {
        label: 'move to side',
        icon: User,
        command: () => {
          ls.closePod(pod.id)
          ls.addPod(pod.type,'side')
        }
      }
      items.value.push(item)
    }
    if (zone === "side") {
      let item: LegacyMenuItem = {
        label: 'move to stage',
        icon: User,
        command: () => {
          ls.closePod(pod.id)
          ls.addPod(pod.type,'stage')
        }
      }
      items.value.push(item)
    }
    items.value.push(item)
  }
}

</script>

<template>
  <UDropdownMenu
      :items="menuItems"
      @update:open="onMenuOpen"
      :ui="{ content: 'w-48' }"
  >
    <template #content-top>
      <div class="p-3 pb-0 text-xs text-dimmed">add to stage for all users</div>
    </template>

    <UButton type="button" :icon="piIcon('ellipsis-v')" color="neutral" variant="ghost" size="sm" class="small-btn" />
  </UDropdownMenu>
</template>

<style scoped>

</style>
