<template>
  <div class="flex justify-center" style="gap: 3px; ">
    <UDropdownMenu
        :items="podsMenuItems"
        @update:open="onPodsMenuOpen"
        :ui="{ content: 'w-50 max-h-[99%]  z-51 overflow-auto mainMenuDropdown' }"
    >
<!--      <UTooltip   :text="t('desktop_sharing')">-->
      <UButton type="button" color="primary" icon="solar:widget-bold" size="lg" variant="ghost"  >
<!--        pods
        <icon-arrow/>-->
      </UButton>
<!--      </UTooltip>-->
    </UDropdownMenu>

<!--    <UDropdownMenu
        :items="layoutMenuItems"
        @update:open="onLayoutMenuOpen"
        :ui="{ content: 'w-48' }"
    >
      <UButton type="button" color="neutral" size="sm" variant="outline" class="small-btn">
        layout
        <icon-arrow/>
      </UButton>
    </UDropdownMenu>-->
  </div>
</template>

<script setup>
import {computed, ref} from 'vue';
import {legacyMenuItems, legacyTieredItems} from "@/ui/menu.js";
import {piIcon} from "@/ui/icons.js";
import panelManager from "@/room/panelManager/panelManager.ts";
import quiz from "@/room/quiz/quiz.ts";
import {useRecordStore} from "@/room/record/recordStore.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import {useLayoutStore} from "@/room/layout/layoutStore.ts";
import {useLocalStore} from "@/stores/localStore.ts";
import {useRoom} from "@/room/composables/useRoom.ts";
import {AllPodRegistry, podRegistry} from "@/room/layout/podRegistry.ts";
import IconArrow from "@/assets/icon/iconArrow.vue";
import appData from "@/plugins/appData.js";


const {layout} = useRoom()

const us = useUsersStore();
const t = useLocalStore().get;

function havePerm(p  ){
  const isAdmin = us.me.role
  if(p === 'whiteboard' || p === 'diagram'){
    return isAdmin;
  }
  if(p === 'playerFile' ){
    return us.perm.player;
  }
  return true
}

/* ---------------- layout menu ---------------- */
const layoutItems = ref([]);
const layoutMenuItems = computed(() => legacyMenuItems(layoutItems.value));

function onLayoutMenuOpen(value) {
  if (value) buildLayoutMenu();
}

const buildLayoutMenu = () => {
  layoutItems.value = []

  layoutItems.value.push({
    label: 'toggleS tage Direction',
    icon: 'pi pi-desktop',
    command: () => {
      layout.toggleStageDirection()
    }
  })

  layoutItems.value.push({
    label: 'toggle Side',
    icon: 'pi pi-desktop',
    command: () => {
      layout.toggleSide()
    }
  })
};

/* ---------------- pods menu (tiered / submenus) ---------------- */
const podsItems = ref([]);
const podsMenuItems = computed(() => legacyTieredItems(podsItems.value));

function onPodsMenuOpen(value) {
  if (value) buildPodsMenu();
}

const buildPodsMenu = () => {
  podsItems.value = []
  AllPodRegistry.forEach((pod) => {

        if (!pod.showInMenu) return;
        if(!havePerm(pod.type)) return;

        const b = {
          label: t(pod.title),
          icon: pod.icon,
          items: []
        }

        if (pod.inDrawer) {
          const n = {
            label: t("show in drawer"),
            icon: pod.icon,
            command: () => {
              layout.addMobilePod(pod)
            }
          };
          b.items.push(n)
        }


        if (pod.inSide && layout.width>1000) {
          const n = {
            label: t("add in left panel"),
            icon: 'lucide:panel-left',
            color: 'warn',
            command: () => {
              layout.addPod(pod.id, 'side')
            }
          };
          b.items.push(n)
        }

        if (pod.inStage) {
          const n = {
            label: t("add in right panel"),
            icon: 'lucide:panel-right',
            badge: 2,
            command: () => {
              layout.addPod(pod.id, 'stage')
            }
          };
          b.items.push(n)
        }

        if (pod.inMainStage && us.me.role) {
          const n = {
            label: t("select as main stage"),
            icon: 'lucide:chess-queen',
            color: 'warning',
            command: () => {
              panelManager.onStageSelected(pod)
              //layout.setMainPod(pod)
            }
          };
          b.items.push(n)
        }

        podsItems.value.push(b)
      }
  )
};

</script>
<style>
.mainMenuDropdown{
  max-height: 85vh!important;
  overflow: auto;
}
</style>
