<script setup lang="ts">
import {ref, onMounted, computed} from 'vue';
//import { ProductService } from '@/service/ProductService';
import { useRouter } from 'vue-router';
import { useDashUserStore} from "src/dash/stores/dashUser.ts";
import { api } from 'src/boot/axios';
import { useLocalStore } from 'src/stores/localStore';
import type { ConnectionListRequest, ConnectionListResponse } from 'src/model/aqiModel_pb';
import appTimer from 'src/components/appTimer/appTimer.ts';
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import DashDataTable from "src/dash/com/dashDataTable.vue";
import {createPagination, type DashColumn} from "src/dash/dashTable.ts";

const props = defineProps({
  Status: String,
  MeetID: Number,
  title: String,
  PanelUserID: String,
});

const local = useLocalStore();
const router = useRouter();
const userStore = useDashUserStore();
const t=local.get;
const loading = ref(false);
const rows = ref([]);
const pagination = ref(createPagination('JoinDate'));

const cols = computed<DashColumn[]>(() => [
  { field: 'ID', header: 'ID', sortable: true },
  { field: 'Name', header: t('name'), sortable: true },
  { field: 'Status', header: t('Status'), sortable: true },
  { field: 'MeetInfoID', header: t('meet_id'), sortable: true },
  { field: 'JoinDate', header: t('JoinDate'), sortable: true },
  { field: 'ExitDate', header: t('ExitDate'), sortable: true },
]);

onMounted(() => {

  fetch()

});

const list = ref();
const totalRecords=ref(200)
function fetch( ) {
  rows.value=[];
  loading.value = true;
  let reqData = {
    Page: pagination.value.page+1,
    Size: pagination.value.rowsPerPage,
    SortBy: pagination.value.sortBy ,
    SortDir: pagination.value.sortDir > 0 ?  'ASC' : 'DESC',
    MeetID: Number(props.MeetID),
    Status: props.Status?.trim(),
    PanelUserID: props.PanelUserID?.trim(),
  } as ConnectionListRequest;
  const body = {
    Secret: userStore.user.GUID,
    Type: 'ConnectionList',
    Data: reqData,
  };

  console.log(body);

  api
      .post('/api', body)
      .then(response => {
        console.log(response);
        loading.value = false;
        let res = response.data as ConnectionListResponse;
        console.log(res);

        if (res.Status != 'ok') {
          useBasicToast().message.type='warn';
          useBasicToast().message.value=res.Status
          return;
        }

        let data = res.Data;
        if (!data) {
          return;
        }
        if (res.Count == 0) {
          return;
        }
        pagination.value.rowsNumber = res.Count;
        // @ts-ignore
        rows.value = data;
        totalRecords.value = res.Count;

        // ...and turn of loading indicator
        loading.value = false;
      })
      .catch(function (error) {
        loading.value = false;
        console.log(error);
      });
}

function copyJoinUrl(obj: any) {
  console.log(obj)
  let url =window.location.origin + '/room/' + obj.MeetInfoID + '/' + obj.PID
  navigator.clipboard.writeText(url);
  obj.copy="ok"
  setTimeout(()=>{
    obj.copy=""
  }, 2000)
  return;
}
</script>

<template>
  <dash-data-table
      :rows="rows"
      :cols="cols"
      :loading="loading"
      :pagination="pagination"
      :title="t(props.title?.trim())"
      export-file-name="connectionList"
      @fetch="fetch"
  >
    <template #Status-cell="{ row }">
      <span>{{ t(row.original.Status) }}</span>
    </template>

    <template #JoinDate-cell="{ row }">
      <span>{{ appTimer.convertLocalTime(row.original.JoinDate, local.current.name) }}</span>
    </template>

    <template #ExitDate-cell="{ row }">
      <span>{{ appTimer.convertLocalTime(row.original.ExitDate, local.current.name) }}</span>
    </template>
  </dash-data-table>
</template>

<style scoped>

</style>
