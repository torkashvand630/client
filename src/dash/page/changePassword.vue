<template>
  <div class="m-3">


    <div style="max-width: 500px;width: 95%">
      <div class="pb-8">{{ t('ChangePassword') }}</div>

      <form @submit.prevent="onSubmit">
        <label for="password1" class="block text-surface-700 dark:text-surface-300 font-medium text-xs mb-1">{{
            t('mewPassword')
          }}</label>
        <dash-password-input id="password1" v-model="password" />
        <div class="mt-10">
          <UButton type="submit" size="sm" :label="t('submit')" block :loading="submitting" />
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import {useLocalStore} from "src/stores/localStore.ts";
import {ref} from "vue";
import {useDashUserStore} from "src/dash/stores/dashUser.ts";
import type { ChangePasswordRequest, ChangePasswordResponse } from 'src/model/aqiModel_pb.ts';
import { api } from 'src/boot/axios';
import { UserInfo } from 'src/dash/UserInfo.ts';
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import DashPasswordInput from "src/dash/com/dashPasswordInput.vue";

const t = useLocalStore().get;
const password = ref('');
const userStore = useDashUserStore();
const submitting = ref(false);

const onSubmit = () => {

  console.log(password.value);
  if (password.value == null || password.value === '') {
    return;
  }
  if (password.value.trim() == '') return;
  submitting.value = true;
  let reqData = {
    Password: password.value,
  } as ChangePasswordRequest;
  const body = {
    Secret: userStore.user.GUID,
    Type: 'ChangePassword',
    Data: reqData,
  };
  api
      .post('/api', body)
      .then(function (response) {
        submitting.value = false;
        console.log(response);
        let data = response.data as ChangePasswordResponse;
        console.log(data);
        switch (data.Status) {
          case 'ok':
            let userTmp: UserInfo = Object.assign(new UserInfo(), data.User);
            userTmp.Status = 'ok';
            userStore.user = userTmp;
            console.log(userStore.user);
            localStorage.setItem('user', JSON.stringify(userTmp));

            useBasicToast().message.type='success';
            useBasicToast().message.value=t('ChangePasswordMsg')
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
