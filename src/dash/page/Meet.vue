<script setup lang="ts">
import {ref, computed, onMounted, watch} from 'vue';
import type { TabsItem } from '@nuxt/ui';
//import { ProductService } from '@/service/ProductService';
import { useDashUserStore} from "src/dash/stores/dashUser.ts";
import { api } from 'src/boot/axios';
import appData from 'src/plugins/appData';
import { useLocalStore } from 'src/stores/localStore';
import type{
  ConnectionListRequest,
   MeetInfoResponse,
  MeetListRequest,
  MeetListResponse
} from 'src/model/aqiModel_pb.ts';
import appTimer from 'src/components/appTimer/appTimer.ts';
import type {MeetInfo} from "src/model/model_pb.ts";
import {useMeetStore} from "src/dash/stores/meetStore.ts";
import ParticipantList from "src/dash/com/ParticipantList.vue";
import ConnectionList from "src/dash/com/connectionList.vue";
import ChatList from "src/dash/com/ChatList.vue";
import RecordFileList from "src/dash/com/recordFileList.vue";
import EditMeet from "src/dash/com/EditMeet.vue";
import NewParticipant from "src/dash/com/NewParticipant.vue";
import MeetInfoVue from "src/dash/com/MeetInfoVue.vue";
import { useRoute, useRouter } from 'vue-router'

const router = useRouter()
const route = useRoute()

console.log(route.params.id)
const meetStore = useMeetStore();
const m = meetStore.current;

let meetId = ref(  0)

const tabItem = ref('info');
const t= useLocalStore().get;
const userStore=useDashUserStore();

const tabs = computed<TabsItem[]>(() => [
  { value: 'info', label: t('info'), slot: 'info' },
  { value: 'edit', label: t('edit'), slot: 'edit' },

  { value: 'NewParticipant', label: t('NewParticipant'), slot: 'NewParticipant' },
  { value: 'AllParticipants', label: t('AllParticipants'), slot: 'AllParticipants' },

  { value: 'connectionsOnline', label: t('connectionsOnline'), slot: 'connectionsOnline' },
  { value: 'connections', label: t('connections'), slot: 'connections' },

  { value: 'chat', label: t('chat'), slot: 'chat' },
  { value: 'recordedFiles', label: t('recordedFiles'), slot: 'recordedFiles' },
]);

function getMeetInfo(id: number) {
  const body = {
    Secret: userStore.user.GUID,
    Type: 'GetMeetFullInfo',
    Data: {
      ID: id,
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
            meetId.value=id
            console.log(m);
            meetStore.set(m);

            break;

          default:
            router.push('/dash/');
            // Notify.create({
            //   type: 'negative',
            //   message: data.Status,
            // });
        }
      })
      .catch(function (error) {
       router.push('/dash/');
        // Loading.hide();
        // Notify.create({
        //   type: 'negative',
        //   message: error,
        // });
      });
}
let id = route.params.id
if(!id) router.push('/');
getMeetInfo(Number(id))

onMounted(() => {

});

</script>

<template>
  <div class="meetPage">
    <div class="m-8">{{meetStore.current.Title}}</div>
    <UTabs v-model="tabItem" :items="tabs" color="neutral" variant="link" class="w-full">
      <template #info>
        <meet-info-vue v-if="tabItem=='info' " />
      </template>
      <template #edit>
        <edit-meet v-if="tabItem=='edit' " />
      </template>

      <template #NewParticipant>
        <new-participant v-if="tabItem=='NewParticipant' " />
      </template>
      <template #AllParticipants>
        AllParticipants
        <ParticipantList v-if="tabItem=='AllParticipants' " Status="all" :MeetID="meetId" PanelUserID="all" />
      </template>

      <template #connectionsOnline>
        <connection-list v-if="tabItem=='connectionsOnline' " Status="join" :MeetID="meetId" PanelUserID="all" />
      </template>
      <template #connections>
        <connection-list v-if="tabItem=='connections' " Status="all" :MeetID="meetId" PanelUserID="all" />
      </template>

      <template #chat>
        <ChatList v-if="tabItem=='chat' " :MeetID="meetId" />
      </template>
      <template #recordedFiles>
        <record-file-list v-if="tabItem=='recordedFiles' " :MeetID="meetId" PanelUserID="all" />
      </template>
    </UTabs>
  </div>

</template>

<style scoped>

</style>
