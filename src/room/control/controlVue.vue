<template>
  <div style="display: flex;gap: 18px;padding: 12px;flex-direction: column">
    <p>{{ t('logout_message') }}</p>

    <UButton color="neutral" variant="soft" size="sm" :icon="piIcon('sign-out')" :label="t('leave_meet')" @click="control.logoutBtnClick"   />
    <div v-if="useUsersStore().me.role && appData.config.demo_meet_id != appData.meet.ID" style="display: flex; flex-direction: column;gap: 14px; margin-top: 15px">
      <p>{{ t('end_meet_message') }}</p>

      <UButton size="sm" color="neutral" variant="soft" :label="t('end_meet')" @click="control.endMeetBtnClick" />
      <div v-if="controlStore.endMeetConfirm" style="display: flex; flex-direction: column;gap: 24px; margin-top: 15px">
        <UAlert
            color="error"
            :title=" t('end_meet_prompt')"
            :description="t('end_meet_prompt2') "
            class="rounded-none"
        />

        <UButton color="warning" size="sm" variant="soft" :label="t('I_am_sure')" @click="control.endMeetConfirmBtnClick()" />
      </div>
    </div>
  </div>

</template>

<script setup lang="ts">
import { piIcon } from "src/ui/icons";
import control from 'src/room/control/control';
import { onMounted } from 'vue';
import { useControlStore } from 'src/room/control/controlStore';
import { useUsersStore } from 'src/room/users/usersStore';
import appData from 'src/plugins/appData';
const controlStore = useControlStore();
import { useLocalStore } from 'src/stores/localStore';
const t = useLocalStore().get;
onMounted(() => {
  controlStore.endMeetConfirm = false;
});
</script>

<style scoped></style>
