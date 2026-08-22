<template>
  <div class="m-3" style="max-width: 500px;width: 95%">


    <div >
      <div class="pb-8">{{ t('createNewMeet') }}</div>

      <form @submit.prevent="onSubmit">
        <div class="createMeetForm">

          <label for="Title1" class="block text-surface-700 dark:text-surface-300 text-xs font-medium mb-1">{{ t('meetName') }}</label>
          <UInput size="sm" id="Title1" type="text" class="w-full mb-5" v-model="model.Title" />

          <label for="UserCount1" class="block text-surface-700 dark:text-surface-300 text-xs font-medium mb-1">{{ t('userCount') }}</label>
          <UInputNumber
              size="sm"
              id="UserCount1"
              v-model="model.UserCount"
              orientation="horizontal"
              :min="2"
              :max="appData.config.maxUserCountInRoom"
              :increment-icon="plusIcon"
              :decrement-icon="minusIcon"
              class="w-full"
          />

          <div class="mt-5">
            <USwitch
                v-model="model.UserNeedPass"
                :label="t('userPassNeed')"
                :checked-icon="lockIcon"
                :unchecked-icon="lockOpenIcon"
                class="mt-1"
                :aria-label="t('userPassNeed')"
            />

            <div v-if="model.UserNeedPass">
              <label for="password1" class="block text-surface-700 dark:text-surface-300 font-medium text-xs mt-4 mb-1">{{ t('userPass') }}</label>
              <dash-password-input id="password1" v-model="model.UserPass" />
            </div>
          </div>

          <USwitch
              v-model="model.AdminNeedPass"
              :label="t('adminPassNeed')"
              :checked-icon="lockIcon"
              :unchecked-icon="lockOpenIcon"
              class="flex mt-7"
              :aria-label="t('adminPassNeed')"
          />

          <div v-if="model.AdminNeedPass">
            <label for="password2" class="block text-surface-700 dark:text-surface-300 font-medium text-xs mt-4 mb-1">{{ t('adminPass') }}</label>
            <dash-password-input id="password2" v-model="model.AdminPass" />
          </div>

          <div class="mt-10">
            <UButton type="submit" size="sm" :label="t('submit')" block :loading="submitting" />
          </div>
          <div v-if="joinUrl != ''" class="mt-8">
            <p class="mb-2">{{t('copy_participent_join_link')}}</p>
            <UInput size="sm" variant="subtle" type="text" class="w-full mb-5" v-model="joinUrl" />
            <UButton
                size="sm"
                :icon="isCopy ? copyIcon : linkIcon"
                :label="t('copy')"
                :color="isCopy ? 'success' : 'neutral'"
                variant="subtle"
                class="m-0"
                @click="copy"
            />
          </div>
        </div>

      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import {useLocalStore} from "src/stores/localStore.ts";
import {ref} from "vue";
import {useDashUserStore} from "src/dash/stores/dashUser.ts";
//import type { ChangePasswordRequest, ChangePasswordResponse } from 'src/model/aqiModel_pb.ts';
import { api } from 'src/boot/axios';
import { UserInfo } from 'src/dash/UserInfo.ts';
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import type { CreateMeetRequest, CreateMeetResponse } from 'src/model/aqiModel_pb';
import appData from 'src/plugins/appData.ts';
import DashPasswordInput from "src/dash/com/dashPasswordInput.vue";
import {piIcon} from "src/ui/icons";

const t = useLocalStore().get;

const plusIcon = piIcon('plus');
const minusIcon = piIcon('minus');
const lockIcon = piIcon('lock');
const lockOpenIcon = piIcon('lock-open');
const copyIcon = piIcon('copy');
const linkIcon = piIcon('link');

const model = ref({
  UserCount: 12,
  Title: 'sample meet',
  UserNeedPass: false,
  AdminNeedPass: false,
  UserPass: '',
  AdminPass: '',
});
const userStore = useDashUserStore();
const submitting = ref(false);
const joinUrl = ref('');
const isCopy=ref(false);
function copy() {
  navigator.clipboard.writeText(joinUrl.value);
  isCopy.value = true;
  setTimeout(()=>{
    isCopy.value = false;
  },1000)
  return;
}

const onSubmit = () => {
  joinUrl.value = '';
  console.log(model.value);
  let m = model.value;
  if (m.Title.trim() == '') return;

  submitting.value = true;
  let reqData = {
    UserPass: m.UserPass,
    UserNeedPass: m.UserNeedPass,
    AdminNeedPass: m.AdminNeedPass,
    AdminPass: m.AdminPass,
    Title: m.Title,
    OwnerID: userStore.user.ID,
    UserCount: Number(m.UserCount),
  } as CreateMeetRequest;
  console.log(reqData);

  const body = {
    Secret: userStore.user.GUID,
    Type: 'CreateMeet',
    Data: reqData,
  };
  api
      .post('/api', body)
      .then(function (response) {
        submitting.value = false;
        console.log(response);
        let data = response.data as CreateMeetResponse;
        console.log(data);
        switch (data.Status) {
          case 'ok':
            joinUrl.value = window.location.origin + '/room/' + data.ID;

            useBasicToast().message.type='success';
            useBasicToast().message.value=t('createNewMeetMessage')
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

</style>
