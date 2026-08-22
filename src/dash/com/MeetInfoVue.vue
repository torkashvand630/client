<script setup lang="ts">
import {ref, onMounted, watch} from 'vue';
//import { ProductService } from '@/service/ProductService';
import {useRoute, useRouter} from 'vue-router';
import { useDashUserStore} from "src/dash/stores/dashUser.ts";
import { api } from 'src/boot/axios';
import appData from 'src/plugins/appData';
import { useLocalStore } from 'src/stores/localStore';
import type { MeetInfoResponse } from 'src/model/aqiModel_pb.ts';
import appTimer from 'src/components/appTimer/appTimer.ts';

import {useMeetStore} from "src/dash/stores/meetStore.ts";

const route = useRoute()
const meetStore = useMeetStore();
const m = meetStore.current;
const router = useRouter();
const value = ref('info');
const t= useLocalStore().get;
const local = useLocalStore();
const userStore=useDashUserStore();
console.log(m.ID);

const openUrl = ref('/room/'+ m.ID);// '/room/' + m.ID;

let items = ref([]);

function convertDate(val:any) {
  if (!val || val == 0) return 0;
  var d = new Date(0);
  d.setUTCSeconds(val);
  if (local.current.name == 'fa') return d.toLocaleDateString('fa-IR-u-nu-latn') + ' ' + d.getHours() + ':' + d.getMinutes();
  return d.toLocaleDateString('EN-u-nu-latn') + ' ' + d.getHours() + ':' + d.getMinutes();
}
function getMeetInfo() {
  let id = route.params.id
  if(!id) router.push('/');
  const body = {
    Secret: userStore.user.GUID,
    Type: 'GetMeetFullInfo',
    Data: {
      ID: Number(id),
    },
  };
  console.log(body);

  api
      .post('/api', body)
      .then(function (response) {

        console.log(response);
        let data = response.data as MeetInfoResponse;
        console.log(data);
        switch (data.Status) {
          case 'ok':
            let m = data.Info; //  Object.assign(new MeetInfo(), data.Info)
            if (!m) return;
            console.log(m);
            openUrl.value="/room/" + m.ID;
            meetStore.set(m);
            items.value = [
              { key: 'ID', val: m.ID },
              {
                key: 'join_meet_link',
                val: window.location.origin + '/room/' + m.ID,
              },
              { key: 'title', val: m.Title },
              { key: 'userCount', val: m.UserCount },
              { key: 'OwnerID', val: m.OwnerID },
              { key: 'adminNeedPass', val: t(String(m.AdminNeedPass)) },
              { key: 'adminPass', val: m.AdminPass },
              { key: 'userNeedPass', val: t(String(m.UserNeedPass)) },

              { key: 'userPass', val: m.UserPass },

              { key: 'InsertDate', val: appTimer.convertLocalTime(m.InsertDate) },
              { key: 'isDelete', val: t(String(m.IsDelete)) },
            ];
            console.log(items);

            break;

          default:
            // Notify.create({
            //   type: 'negative',
            //   message: data.Status,
            // });
        }
      })
      .catch(function (error) {
        // Loading.hide();
        // Notify.create({
        //   type: 'negative',
        //   message: error,
        // });
      });
}
getMeetInfo()
onMounted(() => {
  // getMeetInfo();
  // if (!m.ID) {
  //   router.push('/');
  // } else getMeetInfo();
});


</script>

<template>
  <div class="q-pa-md row  ">
    <table style="margin: 20px 10px">
      <tr v-for="{ key, val } in items" :key="key">
        <th class="m-3 p-1">{{ local.get(key) }}</th>
        <th class="m-3 p-1">{{ val }}</th>
      </tr>
    </table>
  </div>
  <div class="q-pa-md row items-start justify-center q-gutter-md">
    <UButton as="a" :href="openUrl" type="button" size="sm" color="neutral" variant="subtle" label="open meet" class="mx-4" />
    <UButton as="a" target="_blank" :href="openUrl" type="button" size="sm" color="neutral" variant="subtle" label="open meet new tab" />

  </div>
</template>

<style scoped>

</style>
