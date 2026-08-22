<script setup lang="ts">
import {ref, onMounted, computed} from 'vue';
//import { ProductService } from '@/service/ProductService';
import { useRouter } from 'vue-router';
import { useDashUserStore} from "src/dash/stores/dashUser.ts";
import { api } from 'src/boot/axios';
import { useLocalStore } from 'src/stores/localStore';
import type {MeetListResponse} from 'src/model/aqiModel_pb.ts';
import type {MeetInfo} from "src/model/model_pb.ts";
import {useMeetStore} from "src/dash/stores/meetStore.ts";
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import DashDataTable from "src/dash/com/dashDataTable.vue";
import type {DashColumn} from "src/dash/dashTable.ts";
import {piIcon} from "src/ui/icons";

const meetStore = useMeetStore();
const props = defineProps({
  type: String,
  title: String,
});

const local = useLocalStore();
const router = useRouter();
const userStore = useDashUserStore();
const t=local.get;
const loading = ref(false);
const rows = ref([]);

const editIcon = piIcon('pen-to-square');

const cols = computed<DashColumn[]>(() => [
  { id: 'select', header: t('select'), cellClass: 'w-24 p-0 text-center', headerClass: 'w-24 text-center' },
  { field: 'ID', header: 'ID', sortable: true },
  { field: 'Title', header: t('title'), sortable: true },
  { field: 'OnlineUserCount', header: t('OnlineUser'), sortable: true },
]);

onMounted(() => {

  fetch()

});

const list = ref();
const totalRecords=ref(200)
function fetch( ) {
  loading.value = true;

  const body = {
    Secret: userStore.user.GUID,
    Type: props.type,
    Data: {},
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

        // @ts-ignore
        rows.value = data;


        // ...and turn of loading indicator
        loading.value = false;
      })
      .catch(function (error) {
        loading.value = false;
        console.log(error);
      });
}

function selectRow(data: any) {
  console.log(data)
  let m =data as MeetInfo// Object.assign(new MeetInfo(), data);
  console.log(m);
  meetStore.set(m);
  console.log(meetStore.current);
  router.push('/dash/meet/'+ m.ID);
}
</script>

<template>
  <dash-data-table
      :rows="rows"
      :cols="cols"
      :loading="loading"
      :paginate="false"
      :title="t(props.title?.trim())"
      export-file-name="activeMeets"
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
  </dash-data-table>
</template>

<style scoped>

</style>
