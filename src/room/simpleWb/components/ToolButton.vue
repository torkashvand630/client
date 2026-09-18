<script setup lang="ts">
import type { IconName } from '../icons.ts'

/**
 * A single square icon button used throughout the chrome.
 *
 * Touch targets are 40px (44px on coarse pointers) to stay comfortable on
 * phones, which is why the local `.tool-button` sizing wins over the default
 * Nuxt UI `UButton` padding.
 *
 * The tooltip is a Nuxt UI `UTooltip` (the PrimeVue `v-tooltip` directive is
 * gone), and the glyph is a Solar Iconify name rendered by `UIcon`.
 */
const props = withDefaults(
  defineProps<{
    icon: IconName
    label: string
    active?: boolean
    disabled?: boolean
    shortcut?: string
    /**
     * Richer tooltip text. Use this for state-dependent wording ("Undo Draw
     * rectangle") so `label` — the accessible name — stays stable.
     */
    hint?: string
  }>(),
  { active: false, disabled: false, shortcut: undefined, hint: undefined }
)

defineEmits<{ click: [] }>()

const tooltip = () => {
  const text = props.hint || props.label
  return props.shortcut ? `${text} (${props.shortcut})` : text
}
</script>

<template>
  <UTooltip :text="tooltip()" :delay-duration="400" :content="{ side: 'bottom' }">
    <UButton
      type="button"
      :color="active ? 'primary' :  'neutral'"
      :variant="active ? 'soft' : 'ghost'"
      class="tool-button"
      :class="{ 'is-active': active }"
      :disabled="disabled"
      :aria-label="label"
      :aria-pressed="active"
      @click="$emit('click')"
    >
      <UIcon :name="icon" class="size-[18px]" />
    </UButton>
  </UTooltip>
</template>

<style scoped>
.tool-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex: 0 0 auto;
  padding: 0;
  border: 0px solid transparent;
  border-radius: 4px;
 /* background: transparent;*/
 /* color: var(--app-text-muted);*/
  cursor: pointer;
  transition:
    background-color 120ms ease,
    color 120ms ease,
    border-color 120ms ease;
  /* Prevent the browser turning a drawing drag into a scroll/zoom. */
  touch-action: manipulation;
}

.tool-button:hover:not(:disabled) {
  background: var(--app-surface-2);
  color: var(--app-text);
}

/*.tool-button.is-active {
  background: color-mix(in srgb, var(--app-accent) 14%, transparent);
  border-color: color-mix(in srgb, var(--app-accent) 40%, transparent);
  color: var(--app-accent);
}*/

.tool-button:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

@media (pointer: coarse) {
/*  .tool-button {
    width: 44px;
    height: 44px;
  }*/
}
</style>
