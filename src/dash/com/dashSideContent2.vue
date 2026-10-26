
<template>
  <div class="sideBarMenu" style="padding: 10px">
    <template v-if="useDashUserStore().user.Role">
      <div class="sideMenuTitle">{{t('adminMenu')}}</div>
      <UNavigationMenu
          orientation="vertical"
          :items="adminItems"
          :label="t('adminMenu')"
          class="w-full"
      />
    </template>
    <div class="sideMenuTitle">{{t('userMenu')}}</div>
    <UNavigationMenu
        orientation="vertical"
        :items="userItems"
        :label="t('userMenu')"
        class="w-full "
    />
  </div>
</template>

<script setup>
import { computed } from "vue";
import {useLocalStore} from "stores/localStore.js";
import {useDashUserStore} from "src/dash/stores/dashUser.js";
import {useDashStore} from "src/dash/stores/dashStore.js";
import {piIcon} from "src/ui/icons";

const t=useLocalStore().get;

function closeSideBar(){
  useDashStore().Drawer=false
}

const userMenu  = [
  {
    title: 'createNewMeet',
    caption: 'create new meet',
    icon: 'plus',
    link: '/dash/CreateMeet',
  },
  {
    title: 'yourMeetList',
    caption: 'MeetListByOwner',
    icon: 'th-large',
    link: '/dash/MeetListByOwner',
  },
  {
    title: 'yourActiveMeets',
    caption: 'ActiveMeetsByUser',
    icon: 'microsoft',
    link: '/dash/ActiveMeetsByUser',
  },
  {
    title: 'AllParticipants',
    caption: 'Participant list All',
    icon: 'users',
    link: '/dash/ParticipantsAllByOwnerID',
  },
  {
    title: 'connections',
    caption: 'Participant list All',
    icon: 'user-plus',
    link: '/dash/connectionAllByOwnerID',
  },
  {
    title: 'connectionsOnline',
    caption: 'Participant list All',
    icon: 'wifi',
    link: '/dash/connectionOnlineByOwner',
  },
  {
    title: 'recordedFiles',
    caption: 'recordedFiles',
    icon: 'youtube',
    link: '/dash/recordFileListByOwner',
  },
  {
    title: 'ChangePassword',
    caption: 'create new meet',
    icon: 'unlock',
    link: '/dash/changePassword',
  },
];

const adminMenu  = [
  {
    title: 'AllMeet',
    caption: 'All Meet',
    icon: 'th-large',
    link: '/dash/MeetListAll',
  },
  {
    title: 'AllActiveMeets',
    caption: 'active meets',
    icon: 'microsoft',
    link: '/dash/ActiveMeetsAll',
  },
  {
    title: 'AllParticipants',
    caption: 'Participant list All',
    icon: 'users',
    link: '/dash/ParticipantsAll',
  },
  {
    title: 'connections',
    caption: 'Participant list All',
    icon: 'user-plus',
    link: '/dash/connectionAll',
  },
  {
    title: 'connectionsOnline',
    caption: 'connectionAllOnline',
    icon: 'wifi',
    link: '/dash/connectionAllOnline',
  },
  {
    title: 'chat',
    caption: 'Participant Online',
    icon: 'comment',
    link: '/dash/ChatListAll',
  },
  {
    title: 'recordedFiles',
    caption: 'recordedFiles',
    icon: 'youtube',
    link: '/dash/recordFileListAll',
  },
  {
    title: 'panelUsers',
    caption: 'panel user list',
    icon: 'face-smile',
    link: '/dash/PanelUsers',
  },
];

function toItems(menu) {
  return menu.map((item) => ({
    label: t(item.title),
    icon: piIcon(item.icon, 18),
    to: item.link,
    onSelect: closeSideBar,
  }));
}

const adminItems = computed(() => toItems(adminMenu));
const userItems = computed(() => toItems(userMenu));
</script>
<style scoped>
.sideMenuTitle{
margin-top: 20px;
  margin-bottom: 7px;
}
</style>
