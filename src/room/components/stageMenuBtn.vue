<template>
  <div class="flex justify-center" style="gap: 3px;">

    <UDropdownMenu
        :items="podsMenuItems"
        @update:open="onPodsMenuOpen"
        :ui="{ content: 'w-48 max-h-[99%] overflow-auto' }"
    >
      <UButton type="button" color="neutral"   size="sm" variant="outline" class="small-btn">
        pods
        <icon-arrow/>
      </UButton>
    </UDropdownMenu>

    <UDropdownMenu
        :items="layoutMenuItems"
        @update:open="onLayoutMenuOpen"
        :ui="{ content: 'w-48' }"
    >
      <UButton type="button" color="neutral"   size="sm" variant="outline" class="small-btn">
        layout
        <icon-arrow/>
      </UButton>
    </UDropdownMenu>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue';
import { legacyMenuItems, legacyTieredItems } from "@/ui/menu";
import { piIcon } from "@/ui/icons";
import panelManager from "@/room/panelManager/panelManager.js";
import quiz from "@/room/quiz/quiz.js";
import {useRecordStore} from "@/room/record/recordStore.js";
import {useUsersStore} from "@/room/users/usersStore.js";
import {useLayoutStore} from "@/room/layout/layoutStore.js";
import {useLocalStore} from "@/stores/localStore.js";
import {useRoom} from "@/room/composables/useRoom.js";
import {AllPodRegistry, podRegistry} from "@/room/layout/podRegistry.ts";
import IconArrow from "@/assets/icon/iconArrow.vue";

const {meeting, attendees, chat, layout, leave, endMeeting} = useRoom()

const us = useUsersStore();
const t = useLocalStore().get;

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
        const b = {
          label: pod.id,
          icon: pod.icon,
          items: []
        }

        let n = {
          label: "show in drawer",
          icon: pod.icon,
          command: () => {
            layout.addMobilePod(pod)
          }
        };
        b.items.push(n)

        n = {
          label: "add in sidebar",
          icon: pod.icon,
          command: () => {
            layout.addPod(pod.id, 'side')
          }
        };
        b.items.push(n)

        n = {
          label: "add in main panel",
          icon: pod.icon,
          badge: 2,
          command: () => {
            layout.addPod(pod.id, 'stage')
          }
        };
        b.items.push(n)

        n = {
          label: "select as main stage",
          icon: pod.icon,
          command: () => {
            layout.setMainPod(pod)
          }
        };
        b.items.push(n)

        podsItems.value.push(b)
      }
  )
};

</script>
<style>
</style>
