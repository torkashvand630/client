<script setup lang="ts">
import {useUiLayout} from "src/stores/useUiLayout";
import {onMounted} from "vue";
import initApp from "src/plugins/initApp.ts";
import SurfaceBtn from "src/components/surfaceBtn.vue";
import { icons } from "src/ui/icons";
import IconMoon from "@/assets/icon/iconMoon.vue";

const { primaryColors, surfaces, primary, surface, isDarkMode, updateColors ,
  setDarkMode, setSurface , setPrimary , toggleDarkMode ,  darkness,
  toggleDarkness , setDarkness} = useUiLayout();

onMounted(() => {

  let storageTheme = localStorage.getItem('theme');
  if (!storageTheme || storageTheme == '') {
    initApp.setDarkMode(true);
    setDarkMode(true);

  }else {
    if ( storageTheme === 'dark_mode' && !isDarkMode) {
      setDarkMode(true);

    }
    if ( storageTheme === 'light_mode' && isDarkMode) {
      setDarkMode(false);

    }
    if(storageTheme === 'dark_mode'){
      initApp.setDarkMode(true);
      //setDarkMode(true);
    }else {
      initApp.setDarkMode(false);
      //setDarkMode(false);
    }
  }


  let primaryColors=localStorage.getItem('primaryColors');
  if (primaryColors != null && primaryColors != '') {
    updateColors('primary', primaryColors);
  }else {
    updateColors('primary' , 'lime')
  }

  let surfaceStorage=localStorage.getItem('surface');
  if (surfaceStorage != null && surfaceStorage != '') {
    updateColors('surface', surfaceStorage);
  }else {
    updateColors('surface' , 'neutral')
  }

  let storageDarkness = localStorage.getItem('darkness');
  if (storageDarkness != null  ) {
    if( storageDarkness=='false'     )   setDarkness(false);
    else setDarkness(true);

  }
  console.log('storageDarkness',storageDarkness);


});
</script>

<template>
  <surface-btn />

  <UButton
      type="button"
      size="sm"
      color="neutral"
      variant="ghost"
      :aria-label="isDarkMode ? 'light mode' : 'dark mode'"
      @click="toggleDarkMode"
  >
<!--    <icon-moon v-if="isDarkMode"/>-->
    <UIcon   :name="isDarkMode ? 'lucide:moon' : icons.sun" class="size-5" />

  </UButton>
</template>

<style scoped>

</style>
