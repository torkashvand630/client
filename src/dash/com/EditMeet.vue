<template>
  <div class="m-3">


    <div style="max-width: 500px;width: 95%">
      <div class="pb-8">{{ t('ChangePassword') }}</div>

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

          <div>
            <USwitch
                v-model="model.UserNeedPass"
                :label="t('userPassNeed')"
                :checked-icon="lockIcon"
                :unchecked-icon="lockOpenIcon"
                class="mt-7"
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
        </div>

      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import {useLocalStore} from "src/stores/localStore.ts";
import {ref} from "vue";
import {useDashUserStore} from "src/dash/stores/dashUser.ts";
import { api } from 'src/boot/axios';
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import type { CreateMeetRequest, CreateMeetResponse } from 'src/model/aqiModel_pb';
import appData from 'src/plugins/appData.ts';
import {useMeetStore} from "src/dash/stores/meetStore.ts";
import DashPasswordInput from "src/dash/com/dashPasswordInput.vue";
import {piIcon} from "src/ui/icons";

const meetStore = useMeetStore();
const t = useLocalStore().get;
const m = meetStore.current;

const plusIcon = piIcon('plus');
const minusIcon = piIcon('minus');
const lockIcon = piIcon('lock');
const lockOpenIcon = piIcon('lock-open');

const model = ref({
  UserCount: m.UserCount,
  Title: m.Title,
  UserNeedPass: m.UserNeedPass,
  AdminNeedPass: m.AdminNeedPass,
  UserPass: m.UserPass,
  AdminPass: m.AdminPass,
});
const userStore = useDashUserStore();
const submitting = ref(false);
const joinUrl = ref('');
function copy() {
  navigator.clipboard.writeText(joinUrl.value);
}

const onSubmit = () => {

  console.log(model.value);
  let m = model.value;
  if (m.Title.trim() == '') return;

  submitting.value = true;
  let reqData = {
    ID: meetStore.current.ID,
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
    Type: 'EditMeet',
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
            useBasicToast().message.value=t('editMeetMessage')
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
