<script setup lang="ts">
import { piIcon } from "@/ui/icons.ts";
import { computed } from "vue";
import type { TableColumn } from "@nuxt/ui";
//import {useFileStore} from "src/room/file/fileStore.ts";
import appData from "@/plugins/appData.ts";
import {useSettingsStore} from "@/room/settings/settingsStore.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import {useLocalStore} from "@/stores/localStore.ts";
import {useOfficeFileStore} from "@/room/file/office/officeFileStore.ts";
import officeFileService from "@/room/file/office/fileService.ts";

const settingsStore =useSettingsStore()
const us = useUsersStore();
const t = useLocalStore().get;
const fileStore=useOfficeFileStore()

const downloadIcon = piIcon('download');

const rows = computed(() =>
    [...(fileStore.files ?? [])].sort((a: any, b: any) => Number(b?.id ?? 0) - Number(a?.id ?? 0))
);

const columns = computed<TableColumn<any>[]>(() => {
  const cols: TableColumn<any>[] = [];
  if (us.perm.office && fileStore.officeFileDto.enable) {
    cols.push({ id: 'libre', header: 'libre' });
  }
  if (us.perm.office && fileStore.officeFileDto.OnlyOfficeEnable) {
    cols.push({ id: 'only', header: 'only' });
  }
  cols.push(
      { accessorKey: 'name', header: 'name' },
      { accessorKey: 'id', header: 'id' },
      { accessorKey: 'ext', header: 'ext' },
      { id: 'download', header: 'download' },
  );
  return cols;
});

function SelectFile(row : any, officeType : string) {
  if (!row) return;
  console.log(row);

  let id = row.id;
  let name = id + row.ext;
  //if(!id) return;
  officeFileService.sendSelectFile(id, name, officeType);
}
</script>

<template>
  <div class="officeListScroll pod-scroll">
    <UTable :data="rows" :columns="columns" :ui="{ base: 'min-w-full' }">
      <template #libre-cell="{ row }">
        <UButton size="sm" variant="ghost" :icon="piIcon('pen-to-square')" @click="SelectFile(row.original , 'libre')" class="rounded-full" />
      </template>

      <template #only-cell="{ row }">
        <UButton size="sm" variant="ghost" :icon="piIcon('file-check')" @click="SelectFile(row.original, 'only')" class="rounded-full" />
      </template>

      <template #download-cell="{ row }">
        <UButton
            as="a"
            size="sm"
            variant="ghost"
            :icon="downloadIcon"
            target="_blank"
            :href="row.original.serverId === ''
              ? appData.host + '/upload/office/' + row.original.id + row.original.ext
              : appData.host + '/fs/' + row.original.serverId + '/upload/office/' + row.original.id + row.original.ext"
            class="rounded-full"
        />
      </template>
    </UTable>
  </div>
</template>

<style scoped>
.officeListScroll {
  width: 100%;
  height: 100%;
  overflow: auto;
}
</style>
