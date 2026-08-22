<template>
  <div class="m-3">


    <div style="max-width: 500px;width: 95%">
      <div class="pb-8">{{ t('DefineNewParticipant') }}</div>

      <form @submit.prevent="onSubmit">
        <div class="createMeetForm">

          <label for="Title1" class="block text-surface-700 dark:text-surface-300 text-xs font-medium mb-1">{{ t('name') }}</label>
          <UInput size="sm" id="Title1" type="text" class="w-full mb-5" v-model="model.Name" />
          <div class="flex my-4">
            <URadioGroup
                v-model="model.JoinRole"
                orientation="horizontal"
                :items="roleItems"
                class="flex flex-wrap gap-4"
            />
          </div>
          <div v-if="userStore.user.Role" class="flex items-center gap-2 my-6">
            <UCheckbox v-model="model.IsHidden" id="isHidden" name="isHidden" :label="t('HiddenUser')" />
          </div>

          <div class="mt-10">
            <UButton type="submit" size="sm" :label="t('submit')" block :loading="submitting" />
          </div>
        </div>

      </form>
      <div v-if="model.JoinUrl != ''" class="mt-8">
        <p class="mb-2">{{t('copy_participent_join_link')}}</p>
        <UInput size="sm" variant="subtle" type="text" class="w-full mb-5" v-model="model.JoinUrl" />
        <UButton
            size="sm"
            :icon="model.Copy ? copyIcon : linkIcon"
            :label="t('copy')"
            :color="model.Copy ? 'success' : 'neutral'"
            variant="subtle"
            class="m-0"
            @click="copy"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {useLocalStore} from "src/stores/localStore.ts";
import {computed, ref} from "vue";
import {useDashUserStore} from "src/dash/stores/dashUser.ts";
import type { CreateParticipantRequest, CreateParticipantResponse } from 'src/model/aqiModel_pb.ts';
import { api } from 'src/boot/axios';
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import {useMeetStore} from "src/dash/stores/meetStore.ts";
import {piIcon} from "src/ui/icons";

const meetStore = useMeetStore();
const m = meetStore.current;
const t = useLocalStore().get;

const copyIcon = piIcon('copy');
const linkIcon = piIcon('link');

const roleItems = computed(() => [
  { label: t('participant'), value: '0' },
  { label: t('admin'), value: '1' },
]);

const model = ref({
  Name: '',
  JoinRole: "0",
  JoinUrl: '',
  IsHidden: false,
  Copy: false,
});
function copy() {
  model.value.Copy=true
  navigator.clipboard.writeText(model.value.JoinUrl);
  setTimeout(()=>{
    model.value.Copy=false
  },1000)
}
const userStore = useDashUserStore();
const submitting = ref(false);
const joinUrl = ref('');


const onSubmit = () => {
  model.value.JoinUrl = '';
  console.log(model.value);

  if (model.value.Name.trim() == '') return;

  submitting.value = true;
  let reqData = {
    UserName: model.value.Name,
    MeetID: m.ID,
    JoinRole: model.value.JoinRole === '1' ? 1 : 0,
    IsHidden: model.value.IsHidden,
  } as CreateParticipantRequest;
  console.log(reqData);

  const body = {
    Secret: userStore.user.GUID,
    Type: 'CreateParticipant',
    Data: reqData,
  };


  api
      .post('/api', body)
      .then(function (response) {
        submitting.value = false;
        console.log(response);
        let data = response.data as CreateParticipantResponse;
        console.log(data);
        switch (data.Status) {
          case 'ok':
            model.value.JoinUrl = window.location.origin + '/room/' + m.ID + '/' + data.PID;

            useBasicToast().message.type='success';
            useBasicToast().message.value=t('NewParticipantMessage')
            break;

          default:
            useBasicToast().message.type='warn';
            useBasicToast().message.value=data.Status;
        }
      })
      .catch(function (error) {
        submitting.value = false;
        useBasicToast().message.type='warn';
        useBasicToast().message.value=error;

      });

}
</script>

<style scoped>
button {
  height: 38px!important;
}
</style>
