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
import type {DropdownMenuItem} from "@nuxt/ui";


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

  let list2 = []
  let list = podsMenu.getMenu(props.pod, props.zone);
  //if(list.length) list2.push(list);
  list.forEach((item) => {
    list2.push(item)
  })




  if (zone != "main") {
    if (pod.inMainStage && us.me.role) {
     let item: DropdownMenuItem = {
        label: t("select as main stage"),
        icon: 'lucide:chess-queen',
        color: 'warning',
        command: () => {
          panelManager.onStageSelected(pod)
          //layout.setMainPod(pod)
        }
      };
      list2.push(item)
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
      list2.push(item)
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
      list2.push(item)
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
    list2.push(item)
    items.value = list2
  }

  console.log(items);
}

</script>

<template>
  <UDropdownMenu
      arrow
       v-if="props.zone!='main'"
      :items="menuItems"
      :modal="false"
      @update:open="onMenuOpen"
      :ui="{ content: 'w-50 z-51' }"

  >
    <template #content-top>
      <div class="p-3 pb-0 text-xs text-dimmed"> </div>
    </template>

    <UButton type="button" icon="solar:menu-dots-bold" color="neutral" variant="ghost" size="sm" class="small-btn"/>
  </UDropdownMenu>
</template>

<style scoped>

</style>
