<script setup lang="ts">
import { piIcon } from "@/ui/icons.ts";
import { computed } from "vue";
import type { TableColumn } from "@nuxt/ui";
import {useFileStore} from "@/room/file/file/fileStore.ts";
import appData from "@/plugins/appData.ts";
import {useSettingsStore} from "@/room/settings/settingsStore.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import {useLocalStore} from "@/stores/localStore.ts";
import {wbService} from "@/room/simpleWb/wbService.ts";
//import pwaService from "src/room/whiteboard/pwaService.ts";

const settingsStore =useSettingsStore()
const us = useUsersStore();
const t = useLocalStore().get;
const fileStore = useFileStore();

const rows = computed(() =>
    [...(fileStore.files ?? [])].sort((a: any, b: any) => Number(b?.ID ?? 0) - Number(a?.ID ?? 0))
);

const columns = computed<TableColumn<any>[]>(() => {
  const cols: TableColumn<any>[] = [];
  if (us.perm.board) {
    cols.push({ id: 'select', header: 'select' });
  }
  cols.push(
      { accessorKey: 'name', header: 'name' },
      { accessorKey: 'ID', header: 'id' },
      { accessorKey: 'pageCount', header: 'page' },
      { accessorKey: 'ext', header: 'ext' },
      { id: 'download', header: 'download' },
  );
  return cols;
});

function SelectFile(row : any) {
  if (!row) return;
  console.log(row);
  let id = row.ID;
  wbService.sendSelectPage('1', id);
  //pwaService.sendSelectPage('1', id);
}
</script>

<template>
  <div class="">
    <UTable :data="rows" :columns="columns" :ui="{ base: 'min-w-full' }">
      <template #select-cell="{ row }">
        <UButton size="sm" variant="ghost" :icon="piIcon('pen-to-square')" @click="SelectFile(row.original)" class="rounded-full" />
      </template>

      <template #download-cell="{ row }">
        <UButton
            v-if="row.original.ID > 0 && row.original.serverId !== '' "
            as="a"
            size="sm"
            variant="ghost"
            :icon="piIcon('download')"
            target="_blank"
            :href="appData.host +'/fs/' + row.original.serverId + '/upload/pdf/' + settingsStore.meetID + '/' + row.original.pid + row.original.ext"
            class="rounded-full"
        />
        <UButton
            v-if="row.original.ID > 0 && row.original.serverId == '' "
            as="a"
            size="sm"
            variant="ghost"
            :icon="piIcon('download')"
            target="_blank"
            :href="appData.host + '/upload/pdf/' + settingsStore.meetID + '/' + row.original.pid + row.original.ext"
            class="rounded-full"
        />
      </template>
    </UTable>
  </div>
</template>

<style >
.fileListScroll {
  width: 100%;
  height: 100%;
  overflow: auto;
}
.filePanel td{
  min-width: 20px!important;
  padding: 7px!important;
  max-width: 80px;
  overflow: hidden;
}
.filePanel th{
  min-width: 20px!important;
  padding: 7px!important;
  max-width: 80px;
  overflow: hidden;
}
</style>
