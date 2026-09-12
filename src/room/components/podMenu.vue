<script setup lang="ts">
import {piIcon} from "src/ui/icons";
import {computed, ref} from "vue";
import {legacyMenuItems, type LegacyMenuItem} from "src/ui/menu";
import IconArrow from "@/assets/icon/iconArrow.vue";
import type {PodInstance} from "@/room/types/pod.js";
import type {PodZone} from "@/room/types/pod.js";
import podsMenu from "@/room/plugins/podsMenu.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import panelManager from "@/room/panelManager/panelManager.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import {useLocalStore} from "@/stores/localStore.ts";

const User = piIcon('user');
const Times = piIcon('times');

const us = useUsersStore();
const t = useLocalStore().get;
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

  /*if (zone == "main") {
    let item: LegacyMenuItem = {
      label: 'Main Stage',
      color: 'red',
      icon: User,

    }
    items.value.push(item)
  }*/


  // const list = podsMenu.getMenu(props.pod, props.zone);
  // list.forEach((item) => {
  //   items.value.push(item)
  // })


  if (zone != "main") {




    if (pod.inMainStage && us.me.role) {
     let item = {
        label: t("select as main stage"),
        icon: 'lucide:chess-queen',
        color: 'warning',
        command: () => {
          panelManager.onStageSelected(pod)
          //layout.setMainPod(pod)
        }
      };
      items.value.push(item)
    }

    if (zone === "stage" && ls.width>1000 ) {
      let item: LegacyMenuItem = {
        label: t("move to left panel"),
        icon: 'lucide:panel-left',
        command: () => {
          ls.closePod(pod.id)
          ls.addPod(pod.type, 'side')
        }
      }
      items.value.push(item)
    }
    if (zone === "side") {
      let item: LegacyMenuItem = {
        label: t("move to  right panel"),
        icon: 'lucide:panel-right',
        command: () => {
          ls.closePod(pod.id)
          ls.addPod(pod.type, 'stage')
        }
      }
      items.value.push(item)
    }

    let item: LegacyMenuItem  = {
      label: t('close this pod'),
      color: 'red',
      icon: 'lucide:x',
      class: 'text-red-500! dark:text-red-400!',
      command: () => {
        if (zone == 'drawer') {
          ls.drawer = false;
          ls.mobilePod = null;
        } else ls.closePod(props.pod.type)
      }
    }
    items.value.push(item)

  }
}

</script>

<template>
  <UDropdownMenu
       v-if="props.zone!='main'"
      :items="menuItems"
      :modal="false"
      @update:open="onMenuOpen"
      :ui="{ content: 'w-50 z-5' }"

  >
    <template #content-top>
      <div class="p-3 pb-0 text-xs text-dimmed">add to stage for all users</div>
    </template>

    <UButton type="button" icon="solar:menu-dots-bold" color="neutral" variant="ghost" size="sm" class="small-btn"/>
  </UDropdownMenu>
</template>

<style scoped>

</style>
