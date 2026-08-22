<script setup lang="ts">
import {useLocalStore} from "src/stores/localStore.ts";
import {useDashUserStore} from "src/dash/stores/dashUser.ts";
import {useRouter} from "vue-router";
import {piIcon} from "src/ui/icons";

const userStore = useDashUserStore();
const t = useLocalStore().get
const router = useRouter();

const moreIcon = piIcon('ellipsis-v');
const logoutIcon = piIcon('sign-out');

const logout = () => {
  localStorage.removeItem("user");
  router.push('/dash/login');
};
</script>

<template>
  <UPopover :content="{ align: 'end', sideOffset: 4 }">
    <UButton variant="ghost" color="neutral" class="rounded-full" :icon="moreIcon" aria-label="user menu" />

    <template #content>
      <div class="m-4 min-w-[14rem]">
        <div> {{ t('userName') }} : {{ userStore.user.UserName }}</div>
        <div class="mt-4">
          {{ t('role') }} :
          {{ userStore.user.Role == 1 ? t('admin') : t('user') }}
        </div>
        <USeparator class="my-3" />
        <UButton color="warning" class="m-1" block :icon="logoutIcon" :label="t('Logout')" @click="logout" />
      </div>
    </template>
  </UPopover>
</template>

<style scoped>

</style>
