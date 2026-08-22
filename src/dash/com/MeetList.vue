<script setup lang="ts">
import {ref, onMounted, computed} from 'vue';
//import { ProductService } from '@/service/ProductService';
import { useRouter } from 'vue-router';
import { useDashUserStore} from "src/dash/stores/dashUser.ts";
import { api } from 'src/boot/axios';
import { useLocalStore } from 'src/stores/localStore';
import type { MeetListRequest, MeetListResponse } from 'src/model/aqiModel_pb.ts';
import appTimer from 'src/components/appTimer/appTimer.ts';
import type {MeetInfo} from "src/model/model_pb.ts";
import {useMeetStore} from "src/dash/stores/meetStore.ts";
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import DashDataTable from "src/dash/com/dashDataTable.vue";
import {createPagination, type DashColumn} from "src/dash/dashTable.ts";
import {piIcon} from "src/ui/icons";

const props = defineProps({
  OwnerID: String,
  title: String,
});
console.log(props.OwnerID);
const local = useLocalStore();
const meetStore = useMeetStore();
const router = useRouter();
const userStore = useDashUserStore();
const t=local.get;
const loading = ref(false);
const rows = ref([]);
const pagination = ref(createPagination(''));

const editIcon = piIcon('pen-to-square');

const cols = computed<DashColumn[]>(() => [
  { id: 'select', header: t('select'), cellClass: 'w-24 p-0 text-center', headerClass: 'w-24 text-center' },
  { field: 'ID', header: 'ID', sortable: true },
  { field: 'Title', header: t('title'), sortable: true },
  { field: 'UserCount', header: t('userCount'), sortable: true },
  { field: 'InsertDate', header: t('InsertDate'), sortable: true },
]);

onMounted(() => {

  fetch( )

});

const list = ref();
const totalRecords=ref(200)

function fetch( ) {
  loading.value = true;

  let reqData = {
    Page: pagination.value.page+1,
    Size: pagination.value.rowsPerPage,
    SortBy: pagination.value.sortBy,
    SortDir: pagination.value.sortDir > 0 ?  'ASC' : 'DESC',
    OwnerID: props.OwnerID?.trim(),
  } as MeetListRequest;
  const body = {
    Secret: userStore.user.GUID,
    Type: 'MeetList',
    Data: reqData,
  };

  console.log(body);

  api
      .post('/api', body)
      .then(response => {
        console.log(response);
        loading.value = false;
        let res = response.data as MeetListResponse;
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

function copyJoinUrl(obj : any) {
  console.log(obj)
  let url =window.location.origin + '/room/' + obj.MeetInfoID + '/' + obj.PID
  navigator.clipboard.writeText(url);
  obj.copy="ok"
  setTimeout(()=>{
    obj.copy=""
  }, 2000)
  return;
}
function selectRow(data: any) {
  console.log(data)
  let m = data as MeetInfo// Object.assign(new MeetInfo(), data);
  console.log(m);
  meetStore.set(m);
  console.log(meetStore.current);
  router.push('/dash/meet/'+m.ID);
}
</script>

<template>
  <dash-data-table
      :rows="rows"
      :cols="cols"
      :loading="loading"
      :pagination="pagination"
      :title="t(props.title?.trim())"
      export-file-name="meetList"
      @fetch="fetch"
  >
    <template #select-cell="{ row }">
      <UButton
          size="sm"
          color="neutral"
          variant="subtle"
          :icon="editIcon"
          class="m-0 rounded-full"
          @click="selectRow(row.original)"
      />
    </template>

    <template #InsertDate-cell="{ row }">
      <span>{{ appTimer.convertLocalTime(row.original.InsertDate, local.current.name) }}</span>
    </template>
  </dash-data-table>
</template>

<style scoped>

</style>
