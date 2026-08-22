<script setup lang="ts">
import {ref, onMounted, computed} from 'vue';
//import { ProductService } from '@/service/ProductService';
import { useRouter } from 'vue-router';
import { useDashUserStore} from "src/dash/stores/dashUser.ts";
import { api } from 'src/boot/axios';
import { useLocalStore } from 'src/stores/localStore';
import type {  ParticipantListRequest, ParticipantListResponse } from 'src/model/aqiModel_pb.ts';
import appTimer from 'src/components/appTimer/appTimer.ts';
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import DashDataTable from "src/dash/com/dashDataTable.vue";
import {createPagination, type DashColumn} from "src/dash/dashTable.ts";
import {piIcon} from "src/ui/icons";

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
const pagination = ref(createPagination('InsertDate'));

const linkIcon = piIcon('link');
const copyIcon = piIcon('copy');

const cols = computed<DashColumn[]>(() => [
  { id: 'joinLink', header: t('joinLink'), cellClass: 'w-24 p-0 text-center', headerClass: 'w-24 text-center' },
  { field: 'ID', header: 'ID', sortable: true },
  { field: 'PID', header: t('privateID'), sortable: true },
  { field: 'UserName', header: t('name'), sortable: true },
  { field: 'MeetTitle', header: t('meet_title'), sortable: true },
  { field: 'MeetInfoID', header: t('meet_id'), sortable: true },
  { field: 'InsertDate', header: t('InsertDate'), sortable: true },
  { field: 'JoinRole', header: t('role'), sortable: true },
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
  } as ParticipantListRequest;
  const body = {
    Secret: userStore.user.GUID,
    Type: 'ParticipantList',
    Data: reqData,
  };

  console.log(body);

  api
      .post('/api', body)
      .then(response => {
        console.log(response);
        loading.value = false;
        let res = response.data as ParticipantListResponse;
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
      export-file-name="participantList"
      @fetch="fetch"
  >
    <template #joinLink-cell="{ row }">
      <UButton
          v-if="row.original.Predefined"
          size="sm"
          :color="row.original.copy==='ok' ? 'success' : 'neutral'"
          variant="subtle"
          :icon="row.original.copy==='ok' ? copyIcon : linkIcon"
          class="m-0 rounded-full"
          @click="copyJoinUrl(row.original)"
      />
    </template>

    <template #InsertDate-cell="{ row }">
      <span>{{ appTimer.convertLocalTime(row.original.InsertDate, local.current.name) }}</span>
    </template>

    <template #JoinRole-cell="{ row }">
      <span>{{ row.original.JoinRole == 1 ? t('admin') : t('participant') }}</span>
    </template>
  </dash-data-table>
</template>

<style scoped>

</style>
