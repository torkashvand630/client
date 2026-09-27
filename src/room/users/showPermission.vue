<script setup lang="ts">
import { useUsersStore } from 'src/room/users/usersStore.ts';
import { useLocalStore } from 'src/stores/localStore.ts';
import { useUserManagerStore } from 'src/room/users/userManagerStore.ts';

const managerStore = useUserManagerStore();
const us = useUsersStore();
const t = useLocalStore().get;
</script>

<template>
  <UModal
      modal="true"
      v-model:open="managerStore.showPermission"
      :title="t('permissionNotifyHeader')"
      :ui="{ content: 'w-[30rem] max-w-[95%]' }"
  >
    <template #body>
    <div style="gap: 20px;display: flex;flex-direction: column;">

      <div class="permItem">
        <USwitch disabled v-model="us.perm.audio" style="font-size: 10px" />
        <span >{{ t('mic') }}</span>
      </div>
      <div class="permItem">
        <USwitch disabled v-model="us.perm.video" style="font-size: 10px" />
        <span >{{ t('camera') }}</span>
      </div>
      <div class="permItem">
        <USwitch disabled v-model="us.perm.screen" style="font-size: 10px" />
        <span >{{ t('desktop_sharing') }}</span>
      </div>
      <div class="permItem">
        <USwitch disabled v-model="us.perm.board" style="font-size: 10px" />
        <span >{{ t('whiteboard') }}</span>
      </div>

      <div class="permItem">
        <USwitch disabled v-model="us.perm.chat" style="font-size: 10px" />
        <span >{{ t('chat') }}</span>
      </div>
      <div class="permItem">
        <USwitch disabled v-model="us.perm.file" style="font-size: 10px" />
        <span >{{ t('file_management') }}</span>
      </div>

      <div class="permItem">
        <USwitch disabled v-model="us.perm.office" style="font-size: 10px" />
        <span >{{ t('office_file_management') }}</span>
      </div>
      <div class="permItem">
        <USwitch disabled v-model="us.perm.player" style="font-size: 10px" />
        <span >{{ t('mediaPlayer') }}</span>
      </div>
      <div class="permItem">
        <USwitch disabled v-model="us.perm.diagram" style="font-size: 10px" />
        <span >{{ t('diagram') }}</span>
      </div>
      <div class="permItem">
        <USwitch disabled v-model="us.perm.notes" style="font-size: 10px" />
        <span >{{ t('notes') }}</span>
      </div>
      <div class="permItem">
        <USwitch disabled v-model="us.perm.links" style="font-size: 10px" />
        <span >{{ t('webLinks') }}</span>
      </div>
      <div class="permItem">
        <USwitch disabled v-model="us.perm.qaQuestion" style="font-size: 10px" />
        <span >{{ t('qaQuestionPerm') }}</span>
      </div>
      <div class="permItem">
        <USwitch disabled v-model="us.perm.qaAnswer" style="font-size: 10px" />
        <span >{{ t('qaAnswerPerm') }}</span>
      </div>
    </div>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton type="button" label="OK" color="neutral" @click="managerStore.showPermission = false"></UButton>
      </div>
    </template>
  </UModal>
</template>

<style scoped>
.permItem{
  display: flex;
  gap: 10px ;
}

</style>
