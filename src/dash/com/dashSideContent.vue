<script setup lang="ts">
import { computed } from "vue";
import { useBasicToast } from "src/ui/myToast/basicToastStore.ts";
import { piIcon } from "src/ui/icons";

function notify(detail: string) {
  useBasicToast().message.type = 'success';
  useBasicToast().message.value = detail;
}

const adminMenu = [
  {
    title: 'AllMeet',
    caption: 'All Meet',
    icon: 'check',
    link: '/dash/MeetListAll',
  },
  {
    title: 'AllActiveMeets',
    caption: 'active meets',
    icon: 'check',
    link: '/dash/ActiveMeetsAll',
    command: () => notify('File created'),
  },
  {
    title: 'AllParticipants',
    caption: 'Participant list All',
    icon: 'check',
    link: '/dash/ParticipantsAll',
    command: () => notify('File created'),
  },
];

const items = computed(() =>
  adminMenu.map((item) => ({
    label: item.caption,
    icon: piIcon(item.icon, 18),
    to: item.link,
    onSelect: () => item.command?.(),
  })),
);
</script>

<template>
  <div style="padding: 5px">
    <div>
      admin panel
    </div>

    <UNavigationMenu
        orientation="vertical"
        :items="items"
        class="w-full"
        :ui="{ list: 'max-h-[800px] overflow-y-auto' }"
    />
  </div>
</template>

<style scoped>

</style>
