<template>
  <div class="card flex justify-center">
    <UDropdownMenu :items="items" :content="{ align: 'end' }" class="w-full md:w-60">
      <UButton color="neutral" variant="ghost" square :icon="moreIcon" aria-label="menu" />

      <template #content-bottom>
        <div class="px-2 py-1">
          <span class="text-primary font-bold">{{ endLabel }}</span>
        </div>
      </template>
    </UDropdownMenu>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { icons } from "src/ui/icons";

const moreIcon = icons.moreVertical;
const endLabel = "raise_hand";

const itemClick = (event) => {
  console.log(event);
};

const selectedCity = ref();
const cities = ref([
  { name: 'New York', code: 'NY' },
  { name: 'Rome', code: 'RM' },
  { name: 'London', code: 'LDN' },
  { name: 'Istanbul', code: 'IST' },
  { name: 'Paris', code: 'PRS' }
]);

const items = computed(() => [
  [
    { label: 'Documents', type: 'label' },
    { label: 'New', icon: icons.plus, kbds: ['meta', 'N'], onSelect: itemClick },
    { label: 'Search', icon: icons.search, kbds: ['meta', 'S'], onSelect: itemClick },
  ],
  [
    { label: 'Profile', type: 'label' },
    { label: 'Settings', icon: icons.settingsAlt, kbds: ['meta', 'O'], onSelect: itemClick },
    { label: 'Messages', icon: icons.inbox, badge: 2, onSelect: itemClick },
    { label: 'Logout', icon: icons.logout, kbds: ['meta', 'Q'], onSelect: itemClick },
  ],
]);
</script>


<style scoped>

</style>
