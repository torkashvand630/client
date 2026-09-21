<script setup lang="ts">
import { computed } from 'vue'
import { initials } from './utils'

const props = withDefaults(
  defineProps<{
    name: string
    color?: string
    size?: 'xs' | 'sm' | 'md'
    status?: 'active' | 'away' | 'stepped-out'
  }>(),
  { size: 'sm', color: '#64748b' }
)

const text = computed(() => initials(props.name))
const sizeClass = computed(
  () =>
    ({
      xs: 'size-6 text-[10px]',
      sm: 'size-8 text-xs',
      md: 'size-10 text-sm'
    })[props.size]
)
const dotClass = computed(() =>
  props.status === 'active'
    ? 'bg-success'
    : props.status === 'away'
      ? 'bg-warning'
      : 'bg-neutral-400'
)
</script>

<template>
  <span class="relative inline-flex shrink-0">
    <span
      class="inline-flex items-center justify-center rounded-full font-semibold text-white select-none"
      :class="sizeClass"
      :style="{ backgroundColor: color }"
      :title="name"
    >
      {{ text }}
    </span>
    <span
      v-if="status"
      class="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-white dark:ring-neutral-900"
      :class="dotClass"
    />
  </span>
</template>
