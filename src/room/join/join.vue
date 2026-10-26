<script setup>
import {computed, ref} from 'vue';
import SelectLang from "src/ui/selectLang.vue";
import ConfigBtn from "src/components/configBtn.vue";
import {useJoinStore} from 'src/room/join/joinStore';
import {useLocalStore} from 'src/stores/localStore';
import {joinRoom} from 'src/room/join/joinRoom';
import {piIcon} from 'src/ui/icons';

const t = useLocalStore().get;
const joinStore = useJoinStore();
const form = ref(null);
const showPassword = ref(false);

const roleItems = computed(() => { return [
  {label: t('join_as_participant'), value: 0},
  {label: t('join_as_admin'), value: 1}
]});

const submit = async () => {
  console.log('submit');
  joinRoom.join();

};

function joinByNewUser() {
  joinStore.latestJoinInfoEnable = false;
  //joinStore.latestJoinInfoEnable = false;
  joinRoom.GetMeetInfo();
}


</script>

<template>

  <div style="" class="bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-[100vw] overflow-hidden joinPage" >
    <div class="flex flex-col items-center justify-center">
      <div style="border-radius: 56px; padding: 0.3rem;">
        <div class="w-full flex flex-col joinPanel py-5 px-8 sm:px-20"
             style="border-radius: 12px;min-height: 500px;min-width: 400px;justify-content: center;max-width: 550px;align-items: center">
          <div class="text-center mb-8">

            <div class="text-surface-900 dark:text-surface-0 text-3xl font-medium mb-4">
              {{ joinStore.meet.Title }}
            </div>

            <div v-if="joinStore.userName !== ''" class="text-muted-color font-medium">
              {{ joinStore.userName }}
            </div>
          </div>
          <div class="text-red text-center" v-if="joinStore.message !== ''">
            <p>
              {{ t(joinStore.message) }}
            </p>
          </div>
          <div style="min-width: 350px">
            <form @submit.prevent="submit"  >
            <div v-if="joinStore.showFormInput && joinStore.showJoinBtn" class="flex flex-col gap-6 " style="" >

              <URadioGroup
                  v-model="joinStore.param.role"
                  orientation="horizontal"
                  :items="roleItems"
                  class="flex flex-wrap gap-8"
                  size="md"
                  variant="card"
                  style="justify-content: center"
              />

              <div >
                <label for="userName" class="block text-surface-900 dark:text-surface-0 text-sm font-medium  mb-2">{{ t('your_name') }}</label>
                <UInput v-model="joinStore.param.userName" size="sm" id="userName" type="text" class="w-full md:w-[30rem]  " />
              </div>


              <div v-if="(joinStore.param.role === 1 && joinStore.meet.AdminNeedPass) || (joinStore.param.role === 0 && joinStore.meet.UserNeedPass)">
                <label for="password1" class="block text-surface-900 dark:text-surface-0 font-medium text-sl mb-2">{{  t('password') }}</label>
                <UInput
                    v-model="joinStore.param.password"
                    size="sm"
                    id="password1"
                    :type="showPassword ? 'text' : 'password'"
                    class="mb-4 w-full"
                    :ui="{ trailing: 'pe-1' }"
                >
                  <template #trailing>
                    <UButton
                        color="neutral"
                        variant="link"
                        size="sm"
                        :icon="showPassword ? piIcon('eye-slash') : piIcon('eye')"
                        :aria-label="showPassword ? 'Hide password' : 'Show password'"
                        @click="showPassword = !showPassword"
                    />
                  </template>
                </UInput>
              </div>
            </div>
            <div v-if="joinStore.showJoinBtn" style="margin-top: 35px">
              <UButton :disabled="joinStore.disableJoinBtn" :loading="joinStore.submitting" size="sm" type="submit" :label="joinStore.latestJoinInfoEnable ? t('join_room') +' : ' + joinStore.latestJoinInfo.UserName : t('join_room') " class="w-full" />
            </div>
            <div v-if="joinStore.latestJoinInfoEnable && joinStore.showJoinBtn " style="margin-top: 15px">
              <UButton :disabled="joinStore.disableJoinBtn" size="sm" @click="joinByNewUser" :label="t('join_as_new_user')" class="w-full" ></UButton>
            </div>
            </form>

          </div>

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
.joinPanel{
  background-color: var(--ui-color-neutral-200);
}
.joinPanel button{
  justify-content: center;
}
.dark .joinPanel{
  background-color: var(--ui-color-neutral-800);
}
.dark.darkness .joinPanel{
  background-color: var(--ui-color-neutral-900);
}
</style>
