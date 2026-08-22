<script setup>

import initApp from "src/plugins/initApp.js";

import BasicToast from "src/ui/myToast/basicToast.vue";
import {useLocalStore} from "@/stores/localStore.js";


initApp.init()
</script>

<template>
  <UApp :dir="useLocalStore().isRtl ? 'rtl' : 'ltr' ">
    <basic-toast></basic-toast>
    <!--<base-page />-->
    <router-view></router-view>
  </UApp>
</template>
