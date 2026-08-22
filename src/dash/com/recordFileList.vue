<script setup lang="ts">
import {ref, onMounted, computed} from 'vue';
//import { ProductService } from '@/service/ProductService';
import { useRouter } from 'vue-router';
import { useDashUserStore} from "src/dash/stores/dashUser.ts";
import { api } from 'src/boot/axios';
import { useLocalStore } from 'src/stores/localStore';
import type {
  RecordFileListRequest,
  RecordFileListResponse
} from 'src/model/aqiModel_pb';
import appTimer from 'src/components/appTimer/appTimer.ts';
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import DashDataTable from "src/dash/com/dashDataTable.vue";
import {createPagination, type DashColumn} from "src/dash/dashTable.ts";
import {piIcon} from "src/ui/icons";

const props = defineProps({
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
const pagination = ref(createPagination('InsertTime'));

const linkIcon = piIcon('link');
const copyIcon = piIcon('copy');

const cols = computed<DashColumn[]>(() => [
  { id: 'download', header: t('download'), cellClass: 'w-24 p-0 text-center', headerClass: 'w-24 text-center' },
  { field: 'ID', header: 'ID', sortable: true },
  { field: 'type', header: t('type'), sortable: true },
  { field: 'FileName', header: t('fileName'), sortable: true },
  { field: 'MeetId', header: t('meet_id'), sortable: true },
  { field: 'InsertTime', header: t('InsertDate'), sortable: true },
  { field: 'Duration', header: t('duration'), sortable: true },
  { field: 'Completed', header: t('completed'), sortable: true },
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
    PanelUserID: props.PanelUserID?.trim(),
  } as RecordFileListRequest;
  const body = {
    Secret: userStore.user.GUID,
    Type: 'RecordFileList',
    Data: reqData,
  };

  console.log(body);

  api
      .post('/api', body)
      .then(response => {
        console.log(response);
        loading.value = false;
        let res = response.data as RecordFileListResponse;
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
  let url =window.location.origin + '/record/' + obj.FileName ;
  navigator.clipboard.writeText(url);
  obj.copy="ok"
  setTimeout(()=>{
    obj.copy=""
  }, 2000)
  return;
}

function fancyTimeFormat(duration: number) {
  // Hours, minutes and seconds
  const hrs = ~~(duration / 3600);
  const mins = ~~((duration % 3600) / 60);
  const secs = ~~duration % 60;

  // Output like "1:01" or "4:03:59" or "123:03:59"
  let ret = "";

  if (hrs > 0) {
    ret += "" + hrs + ":" + (mins < 10 ? "0" : "");
  }

  ret += "" + mins + ":" + (secs < 10 ? "0" : "");
  ret += "" + secs;

  return ret;
}
</script>

<template>
  <dash-data-table
      :rows="rows"
      :cols="cols"
      :loading="loading"
      :pagination="pagination"
      :title="t(props.title?.trim())"
      export-file-name="recordFileList"
      @fetch="fetch"
  >
    <template #download-cell="{ row }">
      <UButton
          v-if="row.original.type!='stream' && row.original.Completed==5"
          size="sm"
          :color="row.original.copy==='ok' ? 'success' : 'neutral'"
          variant="subtle"
          :icon="row.original.copy==='ok' ? copyIcon : linkIcon"
          class="m-0 rounded-full"
          @click="copyJoinUrl(row.original)"
      />
    </template>

    <template #InsertTime-cell="{ row }">
      <span>{{ appTimer.convertLocalTime(row.original.InsertTime, local.current.name) }}</span>
    </template>

    <template #Duration-cell="{ row }">
      <span>{{ fancyTimeFormat(row.original.Duration) }}</span>
    </template>

    <template #Completed-cell="{ row }">
      <span>{{ row.original.Completed !== 5 ? t('false') : t('true') }}</span>
    </template>
  </dash-data-table>
</template>

<style scoped>

</style>
