<script setup lang="ts">
import {reactive, ref} from 'vue';
import {useLocalStore} from "src/stores/localStore.js";
import {useRouter} from "vue-router";
import SelectLang from "src/ui/selectLang.vue";
import ConfigBtn from "src/components/configBtn.vue";
import type { ChangePasswordRequest, LoginRequest, LoginResponse } from 'src/model/aqiModel_pb.ts';
import { UserInfo } from 'src/dash/UserInfo';
import {useDashUserStore} from "src/dash/stores/dashUser.ts";
import { api, setApi } from 'src/boot/axios';
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import DashPasswordInput from "src/dash/com/dashPasswordInput.vue";
import {piIcon} from "src/ui/icons";

const userIcon = piIcon('user');
const router = useRouter();
const userStore = useDashUserStore();
const local = useLocalStore();
//const userStore = useUserStore();
const submitting = ref(false);
const user = reactive({
  UserName: '',
  password: '',
});

const email = ref('');
const password = ref('');
const checked = ref(false);
const  t=useLocalStore().get;

let login = function (): any {
  if(user.password.trim() == '' || user.UserName.trim() == '') {
    return;
  }
  let reqData = {
    UserName: user.UserName,
    Password: user.password,
  } as LoginRequest;
  const body = {
    Secret: '',
    Type: 'Login',
    Data: reqData,
  };
  console.log(body);

  submitting.value = true;

  api
      .post('/api', body)
      .then(function (response: any) {
        setTimeout(()=>{
          submitting.value = false;
        },1000)
        console.log(response);
        let data = response.data as LoginResponse;
        console.log(data);
        switch (data.Status) {
          case 'ok':
            let userTmp: UserInfo = Object.assign(new UserInfo(), data);
            userStore.user = userTmp;
            console.log(userStore.user);
            localStorage.setItem('user', JSON.stringify(userTmp));
            // localStorage.setItem('jwtToken', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJHVUlEIjoiY3NsdDZqcG40dGptM2gzc3NiMDAiLCJJRCI6ImNzbHQ2anBuNHRqbTNoM3NzYjBnIiwiTmFtZSI6ImFkbWluIiwiUm9sZSI6MSwiVXNlck5hbWUiOiJhZG1pbiIsImF1ZCI6WyJsZWVsYSIsImZyeSJdLCJleHAiOjE3NjcyMjY1MDAsImlzcyI6Imlzc3VlciIsIm5iZiI6MTQyMDA3MDQwMCwic3ViIjoic3ViamVjdCJ9.itav-YzV2CvxWtgBIKZ2YLpuyUDugLQ6_qfGUCjGP8E');
            // setApi.set(appData.host);
            useBasicToast().message.type='success';
            useBasicToast().message.value=t('welcome')
            // Notify.create({
            //   type: 'positive',
            //   message: local.get('welcome'),
            // });
            router.push('/dash/');
            break;
          case 'passNotMatch':
            useBasicToast().message.type='warn';
            useBasicToast().message.value=t('password_not_match')
            // Notify.create({
            //   type: 'negative',
            //   message: local.get('password_not_match'),
            // });
            break;
          case 'userNameNotFound':
            useBasicToast().message.type='warn';
            useBasicToast().message.value=t('user_not_found')
            // Notify.create({
            //   type: 'negative',
            //   message: local.get('user_not_found'),
            // });
            break;
          default:
            useBasicToast().message.type='warn';
            useBasicToast().message.value=data.Status
            // Notify.create({
            //   type: 'negative',
            //   message: data.Status,
            // });
        }
      })
      .catch(function (error: any) {
        submitting.value = false;
        useBasicToast().message.type='warn';
        useBasicToast().message.value=error
        // Notify.create({
        //   type: 'negative',
        //   message: error,
        // });
      });
};
const submit = async () => {
  login();
  // Loading.show()
  // LocalStorage.set('user', user)
  // setTimeout(()=>{
  //   Notify.create({
  //     type: 'negative',
  //     message: "hhh jhj"
  //   })
  //   Loading.hide()
  //   router.push('/')
  // },2000)
};

</script>

<template>

  <div class="bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-[100vw] overflow-hidden">
    <div class="flex flex-col items-center justify-center">
      <div style="border-radius: 56px; padding: 0.3rem; background: linear-gradient(#c6e7c640 5%, rgb(139 216 57 / 0%) 80%)">
        <div class="w-full bg-surface-0 dark:bg-surface-900 py-20 px-8 sm:px-20" style="border-radius: 53px">
          <div class="text-center mb-8">

            <div class="text-surface-900 dark:text-surface-0 text-3xl font-medium mb-4">{{t('WelcomeToSite')}}</div>
            <span class="text-muted-color font-medium">  {{ t('login') }}</span>
          </div>

          <form @submit.prevent="login"  >
            <div>
              <label for="userName2" class="block text-surface-700 dark:text-surface-300 text-xs font-medium mb-1">{{ t('user_name') }}</label>
              <UInput size="sm" id="userName2" type="text" class="w-full md:w-[30rem] mb-6" :icon="userIcon" v-model="user.UserName" />


              <label for="password1" class="block text-surface-700 dark:text-surface-300 font-medium text-xs mb-1">{{ t('password') }}</label>
              <dash-password-input id="password1" v-model="user.password" />


              <div class="flex items-center justify-between mt-2 mb-8 gap-8">
                <div class="q-mt-lg">
                  <div class="q-mt-sm">
                    {{ local.get('dont_have_account') }}
                    <router-link class="text-primary" to="/dash/register">{{ local.get('register') }}</router-link>
                  </div>
                </div>
              </div>
              <UButton type="submit" size="sm" :label="t('login')" block :loading="submitting" />
            </div>
          </form>

        </div>
        <div class="flex items-center justify-center" style="margin-top: 20px;position: relative">
          <select-lang/>
          <config-btn/>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>

</style>
