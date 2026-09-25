<template>

  <UDropdownMenu :items="items" :content="{ align: 'end', sideOffset: 4 }" @update:open="onOpen"
                 :ui="{ content: 'z-51 ' }">
    <UButton color="neutral" variant="ghost" size="sm" class="!p-1" style="margin-top: 5px;padding-top: 5px" aria-label="select language">
      <icon-translate></icon-translate>
    </UButton>

    <template #item="{ item }">
      <span class="flex items-center w-full langItem">
        <UAvatar :src="'/img/flag/' + item.name + '.svg'" class="mr-2 flagAvatar" size="sm" />
        <span>{{ item.label }}</span>
        <UBadge v-if="item.code === localStore.current.id" class="ml-auto" :label="item.badge ?? ''" />
      </span>
    </template>
  </UDropdownMenu>
</template>
<script setup>
import {onMounted, ref} from "vue";
import {langSelect} from "src/ui/langSelect.js";
import {useLocalStore} from "stores/localStore.js";
//import {usePWbStore} from "src/room/whiteboard/wbStore.js";

import IconTranslate from "@/assets/icon/iconTranslate.vue";

const localStore = useLocalStore();
const t = useLocalStore().get;

const buildItems = () => {
  items.value = [];
  localStore.list.forEach(item => {
    items.value.push({
      label: item.title,
      code: item.id,
      name: item.name,
      slot: 'item',
      onSelect: () => itemClick({code: item.id}),
    })
  })
  console.log(localStore.list);
};

const onOpen = (open) => {
  if (open) buildItems();
};

const itemClick = (item) => {
  console.log(item);
 // if (usePWbStore().tmpDisable) return
  langSelect.selectByID(item.code);
  selectedItem.value = item.code;
}

const selectedItem = ref(0);

const items = ref([]);

onMounted(() => {
  buildItems();
})

</script>


<style scoped>
.flagAvatar {
  width: 25px !important;
  height: 20px !important;
}
.langItem{
  display: flex;
  gap: 13px;
}
</style>
