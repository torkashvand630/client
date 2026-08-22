<script setup lang="ts">
import {ref, onMounted, computed} from 'vue';
//import { ProductService } from '@/service/ProductService';
import { useRouter } from 'vue-router';
import { useDashUserStore} from "src/dash/stores/dashUser.ts";
import { api } from 'src/boot/axios';
import { useLocalStore } from 'src/stores/localStore';
import type { ChatListRequest, ChatListResponse } from 'src/model/aqiModel_pb.ts';
import appTimer from 'src/components/appTimer/appTimer.ts';
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import DashDataTable from "src/dash/com/dashDataTable.vue";
import {createPagination, type DashColumn} from "src/dash/dashTable.ts";

const props = defineProps({
  Status: String,
  MeetID: Number,
  title: String,
});

const local = useLocalStore();
const router = useRouter();
const userStore = useDashUserStore();
const t=local.get;
const loading = ref(false);
const rows = ref([]);
const pagination = ref(createPagination('InsertTime'));

const cols = computed<DashColumn[]>(() => [
  { field: 'ID', header: 'ID', sortable: true },
  { field: 'Text', header: t('text'), sortable: true, cellClass: 'max-w-[200px]' },
  { field: 'UserName', header: t('name'), sortable: true },
  { field: 'MeetId', header: t('meet_id'), sortable: true },
  { field: 'InsertTime', header: t('InsertDate'), sortable: true },
  { field: 'IsDelete', header: t('delete'), sortable: true },
]);

onMounted(() => {

  fetch()

});

const list = ref();
const totalRecords=ref(200)
function fetch( ) {
  rows.value=[];
  loading.value = true;
  var s=pagination.value.sortBy
  let reqData = {
    Page: pagination.value.page+1,
    Size: pagination.value.rowsPerPage,
    SortBy: s ,
    SortDir: pagination.value.sortDir > 0 ?  'ASC' : 'DESC',
    MeetID: Number(props.MeetID),
  } as ChatListRequest;
  const body = {
    Secret: userStore.user.GUID,
    Type: 'ChatList',
    Data: reqData,
  };

  console.log(body);

  api
      .post('/api', body)
      .then(response => {
        console.log(response);
        loading.value = false;
        let res = response.data as ChatListResponse;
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
      export-file-name="chatList"
      @fetch="fetch"
  >
    <template #InsertTime-cell="{ row }">
      <span>{{ appTimer.convertLocalTime(row.original.InsertTime, local.current.name) }}</span>
    </template>
  </dash-data-table>
</template>

<style scoped>

</style>
