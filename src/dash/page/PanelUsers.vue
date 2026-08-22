<script setup lang="ts">
import {ref, onMounted, computed} from 'vue';
//import { ProductService } from '@/service/ProductService';
import { useRouter } from 'vue-router';
import { useDashUserStore} from "src/dash/stores/dashUser.ts";
import { api } from 'src/boot/axios';
import { useLocalStore } from 'src/stores/localStore';
import type { PanelUserListRequest, PanelUserListResponse } from 'src/model/aqiModel_pb.ts';
import DashDataTable from "src/dash/com/dashDataTable.vue";
import {createPagination, type DashColumn} from "src/dash/dashTable.ts";

const props = defineProps({
  Status: String,
  MeetID: Number,
  title: String,
  PanelUserID: String,
});
//console.log(props.OwnerID);
const local = useLocalStore();
const router = useRouter();
const userStore = useDashUserStore();
const t=local.get;
const loading = ref(false);
const rows = ref([]);
const pagination = ref(createPagination(''));

const cols = computed<DashColumn[]>(() => [
  { field: 'ID', header: 'ID', sortable: true },
  { field: 'UserName', header: t('userName'), sortable: true },
  { field: 'GUID', header: 'GUID', sortable: true },
  { field: 'Role', header: t('role'), sortable: true },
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
  } as PanelUserListRequest;
  const body = {
    Secret: userStore.user.GUID,
    Type: 'panelUserList',
    Data: reqData,
  };

  console.log(body);

  api
      .post('/api', body)
      .then(response => {
        console.log(response);
        loading.value = false;
        let res = response.data as PanelUserListResponse;
        console.log(res);

        if (res.Status != 'ok') {
          // Notify.create({
          //   type: 'negative',
          //   message: res.Status,
          // });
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
</script>

<template>
  <dash-data-table
      :rows="rows"
      :cols="cols"
      :loading="loading"
      :pagination="pagination"
      :title="t(props.title?.trim())"
      export-file-name="panelUsers"
      @fetch="fetch"
  >
    <template #Role-cell="{ row }">
      <span>{{ row.original.Role == 1 ? t('admin') : t('user') }}</span>
    </template>
  </dash-data-table>
</template>

<style scoped>

</style>
