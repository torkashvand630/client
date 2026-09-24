<template>
  <div style="padding: 0 12px">
    <div  v-if="managerStore.permissionModel.type == 'user'" class="card flex justify-center " style="margin-bottom: 15px">
      <UTabs v-model="tabValue" :items="options" :content="false" class="w-full" />
    </div>
    <div v-if="managerStore.tab.value=='permissions' " class="permList" style="gap: 20px;display: flex;flex-direction: column;">

      <div class="permItem">
        <USwitch v-model="managerStore.permissionModel.per.audio" style="font-size: 10px" />
        <span >{{ t('mic') }}</span>
      </div>
      <div class="permItem">
        <USwitch v-model="managerStore.permissionModel.per.video" style="font-size: 10px" />
        <span >{{ t('camera') }}</span>
      </div>

      <div class="permItem">
        <USwitch v-model="managerStore.permissionModel.per.screen" style="font-size: 10px" />
        <span >{{ t('desktop_sharing') }}</span>
      </div>
      <div class="permItem">
        <USwitch v-model="managerStore.permissionModel.per.board" style="font-size: 10px" />
        <span >{{ t('whiteboard') }}</span>
      </div>

      <div class="permItem">
        <USwitch v-model="managerStore.permissionModel.per.chat" style="font-size: 10px" />
        <span >{{ t('chat') }}</span>
      </div>
      <div class="permItem">
        <USwitch v-model="managerStore.permissionModel.per.file" style="font-size: 10px" />
        <span >{{ t('file_management') }}</span>
      </div>

      <div class="permItem">
        <USwitch v-model="managerStore.permissionModel.per.office" style="font-size: 10px" />
        <span >{{ t('office_file_management') }}</span>
      </div>
      <div class="permItem">
        <USwitch v-model="managerStore.permissionModel.per.player" style="font-size: 10px" />
        <span >{{ t('mediaPlayer') }}</span>
      </div>
      <div class="permItem">
        <USwitch v-model="managerStore.permissionModel.per.diagram" style="font-size: 10px" />
        <span >{{ t('diagram') }}</span>
      </div>
      <div class="permItem">
        <USwitch v-model="managerStore.permissionModel.per.notes" style="font-size: 10px" />
        <span >{{ t('notes') }}</span>
      </div>
      <div class="permItem">
        <USwitch  v-model="managerStore.permissionModel.per.links" style="font-size: 10px" />
        <span >{{ t('webLinks') }}</span>
      </div>
      <div class="permItem">
        <USwitch  v-model="managerStore.permissionModel.per.qaQuestion" style="font-size: 10px" />
        <span >{{ t('qaQuestionPerm') }}</span>
      </div>
      <div class="permItem">
        <USwitch  v-model="managerStore.permissionModel.per.qaAnswer" style="font-size: 10px" />
        <span >{{ t('qaAnswerPerm') }}</span>
      </div>

      <div class="card flex justify-center " style="justify-content: center;display: flex">
        <UButton color="neutral" variant="soft" size="sm" type="button" :label="t('send')" :icon="piIcon('send')" :loading="submitting" @click="permissionSave" />

      </div>

    </div>

    <div v-if="managerStore.tab.value=='userManagement' " style="padding: 25px" >
      <div >
        <div   style="padding: 10px;display: flex;align-items: center ; gap: 7px ">
        <USwitch v-model="changRole" id="changRole" style="font-size: 10px" />
        <label for="changRole"> {{ managerStore.permissionModel.currentUserRole ?  t('changUserRoleToParticipant') : t('changUserRoleToAdmin')  }} </label>
        </div>
        <div  v-if="changRole" class="card flex justify-center " style="justify-content: center;display: flex; margin-top: 20px" >
          <UButton color="neutral" variant="soft" size="sm" type="button" :label="t('send')" :icon="piIcon('send')" :loading="submitting" @click="sendChangRole" />
        </div>

      </div>
      <USeparator />
      <div   style="padding: 10px;display: flex;align-items: center ; gap: 7px ">
        <USwitch v-model="managerStore.blockUserToggleBtn" id="blockUser" style="font-size: 10px" />
        <label for="blockUser"> {{ t('blockUserToggleBtn') }} </label>
      </div>

      <div v-if="managerStore.blockUserToggleBtn" class="card flex justify-center " style="justify-content: center;display: flex; margin-top: 20px">
        <UButton color="neutral" variant="soft" size="sm" type="button" :label="t('send')" :icon="piIcon('send')" :loading="submitting" @click="blockUserSave" />

      </div>
    </div>
  </div>

</template>

<script setup lang="ts">
import { piIcon } from "src/ui/icons";
import { useUsersStore } from 'src/room/users/usersStore';
import { useLocalStore } from 'src/stores/localStore';
import { useUserManagerStore } from 'src/room/users/userManagerStore';
import PermissionService from 'src/room/users/permissionService';
import permissionService from 'src/room/users/permissionService';
import {computed, onMounted, ref, watch} from 'vue';
// import {useChatStore} from 'src/room/chat/chatStore.ts';
// import chatService from 'src/room/chat/chatService.ts';
//import { symRoundedRemoveModerator, symRoundedSend, symRoundedToc } from '@quasar/extras/material-symbols-rounded';

const us = useUsersStore();
const t = useLocalStore().get;
const managerStore = useUserManagerStore();
const changRole = ref(false)
//const chatStore = useChatStore();
const submitting = ref(false);
const options = ref([
  { icon: piIcon('sliders-h'), value: 'permissions', label: t('permissions') },
  { icon: piIcon('ban'), value: 'userManagement', label: t('userManagement') },
]);

const tabValue = computed({
  get: () => managerStore.tab.value,
  set: (v: string) => {
    if (!v) return;
    managerStore.tab.value = v;
  },
});

function sendChangRole() {
  submitting.value = true;
  setTimeout(() => {
    submitting.value = false;
  }, 1500);
  console.log('send changRole');
  permissionService.sendChangRole()
}

function permissionSave() {
  submitting.value = true;
  setTimeout(() => {
    submitting.value = false;
  }, 1500);
  // let perm = Object.assign(new Permissions(), permissionModel.per)
  // console.log("perm")
  //if(managerStore.permissionModel.per)
  PermissionService.sendPermission();
}

function blockUserSave() {
  if (managerStore.blockUserToggleBtn){
    submitting.value = true;
    setTimeout(() => {
      submitting.value = false;
    }, 1500);
    permissionService.sendBlockUser(managerStore.permissionModel.userID);
  }

}

</script>

<style scoped>
.permItem{
  display: flex;
  gap: 10px ;

}

</style>
