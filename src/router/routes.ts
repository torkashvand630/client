import { type RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  // {
  //   path: '/user/:id',
  //   component: () => import('src/room/room.vue'),
  //   children: [{ path: 'room', component: () => import('src/room/room.vue') }],
  //   meta: { auth: 'not important' },
  // },

  {
    path: '/room/:id',
    component: () => import('src/room/basecPage2.vue'),
    meta: { auth: 'not important' },
  },
  {
    path: '/room/:id/:pid',
    component: () => import('src/room/basecPage2.vue'),
    meta: { auth: 'not important' },
  },

  {
    path: '/',
    component: () => import('src/dash/MainLayout.vue'),
     children: [{ path: '', component: () => import('src/dash/index.vue') }],
    meta: { auth: 'need' },
  },
  {
    path: '/dash',
    component: () => import('src/dash/MainLayout.vue'),
    children: [
      { path: '', component: () => import('src/dash/index.vue') },

      // { path: 'MeetList', component: () => import('src/dash/page/MeetList.vue') },
       { path: 'MeetListAll', component: () => import('src/dash/page/MeetListAll.vue') },
      {
        path: 'MeetListByOwner',
        component: () => import('src/dash/page/MeetListByOwner.vue'),
      },
       { path: 'CreateMeet', component: () => import('src/dash/page/CreateMeet.vue') },
       { path: 'Meet/:id', component: () => import('src/dash/page/Meet.vue') },

      {
        path: 'ActiveMeetsAll',
        component: () => import('src/dash/page/ActiveMeetsAll.vue'),
      },
      {
        path: 'ActiveMeetsByUser',
        component: () => import('src/dash/page/ActiveMeetsByUser.vue'),
      },
      {
        path: 'ParticipantsAll',
        component: () => import('src/dash/page/ParticipantsAll.vue'),
      },
      {
        path: 'ParticipantsAllByOwnerID',
        component: () => import('src/dash/page/ParticipantsAllByOwnerID.vue'),
      },
       { path: 'ChatListAll', component: () => import('src/dash/page/ChatListAll.vue') },

       { path: 'PanelUsers', component: () => import('src/dash/page/PanelUsers.vue') },
      {
        path: 'changePassword',
        component: () => import('src/dash/page/changePassword.vue'),
      },
      {
        path: 'connectionAll',
        component: () => import('src/dash/page/connectionAll.vue'),
      },

      {
        path: 'connectionAllByOwnerID',
        component: () => import('src/dash/page/connectionAllByOwnerID.vue'),
      },
      {
        path: 'connectionAllOnline',
        component: () => import('src/dash/page/connectionAllOnline.vue'),
      },
      {
        path: 'connectionOnlineByOwner',
        component: () => import('src/dash/page/connectionOnlineByOwner.vue'),
      },
      {
        path: 'recordFileListAll',
        component: () => import('src/dash/page/recordFileAll.vue'),
      },
      {
        path: 'recordFileListByOwner',
        component: () => import('src/dash/page/recordFileAllByOwner.vue'),
      },
    ],
    meta: { auth: 'need' },
  },

  {
    path: '/dash',
    component: () => import('src/dash/AuthLayout.vue'),
    children: [
      { path: '/', redirect: '/login' },
      { path: 'login', component: () => import('src/dash/page/login.vue') },
      { path: 'register', component: () => import('src/dash/page/Register.vue') },
    ],
    meta: { auth: 'no need' },
  },
  {
    path: '/:catchALL(.*)*',
    name: 'notfound',
    component: () => import('src/dash/NotFound.vue'),
  },



  // {
  //   path: '/:catchAll(.*)*',
  //   component: () => import('src/dash/page/ErrorNotFound.vue'),
  // },
];

export default routes;
