<script setup lang="ts">
import {useLocalStore} from "src/stores/localStore.ts";
import {piIcon} from "src/ui/icons";

const t=useLocalStore().get;
const plusIcon = piIcon('plus');
</script>

<template>
  <UButton as="a" href="/dash/CreateMeet" color="neutral" variant="subtle" class="m-7" :icon="plusIcon"
           :label="t('createNewMeet')" />
</template>

<style scoped>

</style>
