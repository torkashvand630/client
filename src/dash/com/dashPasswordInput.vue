<script setup lang="ts">
/**
 * Password field with a reveal toggle.
 *
 * Replaces PrimeVue's `<Password :toggleMask="true" :feedback="false">` wrapped
 * in `<IconField><InputIcon/>`: Nuxt UI's `UInput` exposes `#leading` /
 * `#trailing` slots instead, so the lock icon and the eye button live there.
 */
import { ref } from 'vue'
import { piIcon } from 'src/ui/icons'

const props = withDefaults(
  defineProps<{
    id?: string
    /** Rendered inside the field as a leading adornment. */
    leadingIcon?: string
    placeholder?: string
  }>(),
  { leadingIcon: 'unlock' },
)

const model = defineModel<string>({ default: '' })
const show = ref(false)

const lockIcon = piIcon(props.leadingIcon)
const eyeIcon = piIcon('eye')
const eyeSlashIcon = piIcon('eye-slash')
</script>

<template>
  <UInput
      v-model="model"
      :id="id"
      size="sm"
      :type="show ? 'text' : 'password'"
      :placeholder="placeholder"
      :icon="lockIcon"
      class="mb-4 w-full"
      :ui="{ trailing: 'pe-1' }"
  >
    <template #trailing>
      <UButton
          color="neutral"
          variant="link"
          size="sm"
          :icon="show ? eyeSlashIcon : eyeIcon"
          :aria-label="show ? 'Hide password' : 'Show password'"
          :aria-pressed="show"
          tabindex="-1"
          @click="show = !show"
      />
    </template>
  </UInput>
</template>

<style scoped>

</style>
