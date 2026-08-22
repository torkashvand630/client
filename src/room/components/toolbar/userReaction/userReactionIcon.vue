<script setup lang="ts">
import { computed } from "vue";
import { reactionIcon } from "@/ui/icons";

let props = defineProps({ reaction: Number, size: Number, color: String });


/** Reaction ids come from the protocol; unknown ids simply render nothing. */
const name = computed(() => reactionIcon(props.reaction));

const style = computed(() => ({
  ...(props.size ? { width: `${props.size}px`, height: `${props.size}px` } : {}),
  ...(props.color ? { color: props.color } : {}),
}));
</script>

<template>

  <UIcon v-if="name"   :name="name" :style="style" />
</template>
