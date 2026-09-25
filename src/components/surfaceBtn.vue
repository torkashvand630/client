<script setup>
import {useUiLayout} from "src/stores/useUiLayout.js";

import IconColor from "@/assets/icon/iconColor.vue";

const {
  primaryColors,
  surfaces,
  primary,
  surface,
  isDarkMode,
  updateColors,
  setDarkMode,
  setSurface,
  setPrimary,
  darkness,
  toggleDarkness
} = useUiLayout();
</script>

<template>
  <UPopover :content="{ align: 'end', sideOffset: 4 }" :ui="{ content: 'z-51 ' }">
    <UButton color="neutral" variant="ghost"  size="sm" aria-label="theme colors">
      <icon-color/>
    </UButton>

    <template #content>
      <div class="config-panel p-3">
        <div>
          <span class="config-label">Primary</span>
          <div class="config-colors">
            <button
                v-for="pc of primaryColors"
                :key="pc.name"
                type="button"
                :title="pc.name"
                :class="['color-button', { selected: primary === pc.name }]"
                :style="{ backgroundColor: pc.palette['500'] }"
                @click="updateColors('primary', pc.name)"
            />
          </div>

        </div>
        <div style="padding-top: 14px">
          <span class="config-label">Surface</span>
          <div class="config-colors">
            <button
                v-for="s of surfaces"
                :key="s.name"
                type="button"
                :title="s.name"
                :class="[
                            'color-button',
                            {
                                selected: surface
                                    ? surface === s.name
                                    : isDarkMode
                                    ? s.name === 'gray'
                                    : s.name === 'slate',
                            },
                        ]"
                :style="{ backgroundColor: s.palette['500'] }"
                @click="updateColors('surface', s.name)"
            />
          </div>
        </div>
        <div class=" items-center mt-4 ">

          <USwitch   :model-value="darkness" size="sm" default-value label="darkness" @update:model-value="toggleDarkness" />
        </div>

      </div>
    </template>
  </UPopover>
</template>
