<script setup lang="ts">
import {useToast} from "@nuxt/ui/composables/useToast";
import {useBasicToast} from "src/ui/myToast/basicToastStore.ts";
import {onMounted, watch} from "vue";

const toast = useToast();
const myToast = useBasicToast()

const colorMap: Record<string, 'success' | 'error' | 'warning' | 'info' | 'primary' | 'neutral'> = {
  success: 'success',
  error: 'error',
  danger: 'error',
  warn: 'warning',
  warning: 'warning',
  info: 'info',
  secondary: 'neutral',
  contrast: 'neutral',
}

watch(myToast.message, (newValue, oldValue) => {
  console.log(newValue);
  console.log(oldValue);
  if (!newValue) {
    return
  }
  if (newValue.value !== '') {
    let value = newValue.value;
    newValue.value = '';
    toast.add({
      title: newValue.summary,
      description: value,
      color: colorMap[newValue.type] ?? 'info',
      duration: 7000,
    });
  }
});

const onReply = () => {
  toast.clear();
}

const onClose = () => {
  toast.clear();
}
onMounted(() => {
  console.log("basic toast mounted");
})
</script>

<template>
  <!-- Toasts are rendered by <UApp> -->
</template>

<style scoped>

</style>
