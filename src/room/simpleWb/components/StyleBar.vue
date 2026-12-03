<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SelectionCapabilities, StyleState, ToolId } from '@/room/simpleWb/types'
import { PaletteIcon, StyleIcon } from '../icons.ts'

const props = defineProps<{
  style: StyleState
  tool: ToolId
  /** How many objects are selected — drives the "applies to" hint. */
  selectionCount: number
  /** Which properties the selected objects support. Ignored with no selection. */
  capabilities: SelectionCapabilities
}>()

const emit = defineEmits<{ patch: [Partial<StyleState>] }>()

/** Swatches cover the common ink colours plus neutrals that read in both themes. */
const SWATCHES = [
  // '#0f172a',
  '#64748b',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  // '#ffffff'
]

const strokeWidths = [1, 2, 3, 4, 6, 10, 16, 24 , 28, 32, 48].map((n) => ({ label: `${n} px`, value: n }))

const strokeStyles = [
  { label: 'Solid', value: 'solid' as const },
  { label: 'Dashed', value: 'dashed' as const },
  { label: 'Dotted', value: 'dotted' as const }
]

const fontFamilies = [
  { label: 'Inter', value: 'Inter, system-ui, sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Courier', value: '"Courier New", monospace' },
  { label: 'Comic', value: '"Comic Sans MS", "Chalkboard SE", cursive' }
]

const fontSizes = [12, 16, 20, 24, 32, 40, 56, 72].map((n) => ({ label: `${n} px`, value: n }))

const eraserWidths = [12, 24, 48, 80].map((n) => ({ label: `${n} px`, value: n }))

/** Brushes are wanted much thicker than shape outlines, hence the larger range. */
const brushWidths = [4, 8, 12, 20, 28, 32, 48, 64].map((n) => ({ label: `${n} px`, value: n }))

/**
 * Which controls make sense right now.
 *
 * With a selection the answer comes from the objects themselves (`capabilities`)
 * so we never show a control that would do nothing — no font dropdowns for a
 * rectangle, no interior fill for a line. With no selection we show what the
 * active tool will use when it draws.
 */
const hasSelection = computed(() => props.selectionCount > 0)
const showStroke = computed(() =>
  hasSelection.value ? props.capabilities.color : props.tool !== 'eraser'
)
const showStrokeWidth = computed(() =>
  hasSelection.value ? props.capabilities.strokeWidth : props.tool !== 'eraser'
)
const showFill = computed(() =>
  hasSelection.value
    ? props.capabilities.fill
    : props.tool === 'rect' || props.tool === 'ellipse'
)
const showText = computed(() =>
  hasSelection.value ? props.capabilities.text : props.tool === 'text'
)
const showEraser = computed(() => !hasSelection.value && props.tool === 'eraser')

/**
 * The brush swaps in its own width/opacity. Showing these *instead of* the shape
 * ones — rather than alongside — means there is only ever one width and one
 * opacity control on screen, each bound to the value the current tool will use.
 */
const showBrush = computed(() => !hasSelection.value && props.tool === 'brush')
const showShapeWidth = computed(() => showStrokeWidth.value && !showBrush.value)

/**
 * Nuxt UI popovers are state driven (`v-model:open`) rather than imperative
 * (PrimeVue's `popover.toggle($event)`), so the open state lives here.
 */
const strokeOpen = ref(false)
const fillOpen = ref(false)

function patch(next: Partial<StyleState>): void {
  emit('patch', next)
}

function onOpacity(value: number | number[]): void {
  if(Array.isArray(value)) return
  //console.error('onOpacity', value)
  const next = (Array.isArray(value) ? value[0] : value) / 100
  // Route the slider to whichever opacity the current tool actually reads.
  patch(showBrush.value ? { brushOpacity: next } : { opacity: next })
}

/** Percentage shown next to the opacity slider, for the tool in play. */
const opacityPercent = computed(() =>
  Math.round((showBrush.value ? props.style.brushOpacity : props.style.opacity) * 100)
)

/**
 * Header text. With a selection it names what is being edited, which is what
 * makes the reduced control set read as intentional rather than as missing UI.
 */
const heading = computed(() => {
  if (!hasSelection.value) return 'Style for new shapes'
  const what = props.capabilities.text
    ? props.capabilities.strokeWidth
      ? 'mixed'
      : 'text'
    : 'shape'
  const plural = props.selectionCount === 1 ? '' : 's'
  return what === 'mixed'
    ? `Editing ${props.selectionCount} objects`
    : `Editing ${props.selectionCount} ${what}${plural}`
})

</script>

<template>
  <section class="stylebar surface-panel" aria-label="Style options">


    <div class="stylebar-controls app-scroll-x">
      <!-- Stroke / ink colour -->
      <div v-if="showStroke" class="control">
        <UPopover portal="#simpleWb_box"  v-model:open="strokeOpen" :content="{ side: 'top', align: 'start' }">
          <button
            id="stroke-swatch"
            type="button"
            class="swatch-trigger"
            portal="#simpleWb_box"
            :aria-label="`Stroke colour ${style.stroke}`"
          >
            <span class="swatch-chip" :style="{ background: style.stroke }" />
<!--          <UIcon :name="PaletteIcon" class="size-[13px]" />-->
          </button>

          <template   portal="#simpleWb_box" #content>
            <div   portal="#simpleWb_box" class="palette-panel">
              <div class="palette" role="group" aria-label="Stroke colour">
                <button
                  v-for="color in SWATCHES"
                  :key="color"
                  type="button"
                  class="palette-chip"
                  :class="{ 'is-selected': style.stroke === color }"
                  :style="{ background: color }"
                  :aria-label="color"
                  @click="patch({ stroke: color })"
                />
              </div>
              <label class="palette-custom">
                <span>Custom</span>
                <input
                  type="color"
                  :value="style.stroke"
                  @input="patch({ stroke: ($event.target as HTMLInputElement).value })"
                />
              </label>
            </div>
          </template>
        </UPopover>
      </div>

      <!-- Stroke width (shapes, lines, freehand) -->
      <div v-if="showShapeWidth" class="control">

        <USelect
          id="stroke-width"
          class="w-20"
          variant="soft"
          :model-value="style.strokeWidth"
          :items="strokeWidths"
          label-key="label"
          value-key="value"
          portal="#simpleWb_box"
          @update:model-value="patch({ strokeWidth: $event })"
        />
         
      </div>

      <!-- Brush width — replaces the stroke width while the brush is active -->
      <div v-if="showBrush" class="control">
<!--        <label class="control-label" for="brush-width">Brush width</label>-->
        <USelect
          id="brush-width"
          class="w-20"
          variant="soft"
          portal="#simpleWb_box"
          data-testid="brush-width"
          :model-value="style.brushWidth"
          :items="brushWidths"
          label-key="label"
          value-key="value"
          @update:model-value="patch({ brushWidth: $event })"
        />
      </div>

      <!-- Dash pattern — a stroke concern, so it follows the width, not the colour -->
      <div v-if="showStrokeWidth" class="control">
<!--        <label class="control-label" for="stroke-style">Line</label>-->
        <USelect
          id="stroke-style"
          class="w-18"
          variant="soft"
          portal="#simpleWb_box"
          :model-value="style.strokeStyle"
          :items="strokeStyles"
          label-key="label"
          value-key="value"
          @update:model-value="patch({ strokeStyle: $event })"
        />
      </div>

      <!-- Shape fill -->
      <div v-if="showFill" class="control">
<!--        <span class="control-label">Fill</span>-->
        <div class="button-group">
          <button
            type="button"
            class="mini-button"
            :class="{ 'is-on': style.fillEnabled }"
            :aria-pressed="style.fillEnabled"
            aria-label="Toggle fill"
            @click="patch({ fillEnabled: !style.fillEnabled })"
          >
            {{ style.fillEnabled ? 'On' : 'Off' }}
          </button>
          <UPopover v-model:open="fillOpen" :content="{ side: 'top', align: 'start' }">
            <button
              type="button"
              class="swatch-trigger"
              :disabled="!style.fillEnabled"
              :aria-label="`Fill colour ${style.fill}`"
            >
              <span class="swatch-chip" :style="{ background: style.fill }" />
            </button>

            <template #content>
              <div class="palette-panel">
                <div class="palette" role="group" aria-label="Fill colour">
                  <button
                    v-for="color in SWATCHES"
                    :key="color"
                    type="button"
                    class="palette-chip"
                    :class="{ 'is-selected': style.fill === color }"
                    :style="{ background: color }"
                    :aria-label="color"
                    @click="patch({ fill: color, fillEnabled: true })"
                  />
                </div>
                <label class="palette-custom">
                  <span>Custom</span>
                  <input
                    type="color"
                    :value="style.fill"
                    @input="patch({ fill: ($event.target as HTMLInputElement).value, fillEnabled: true })"
                  />
                </label>
              </div>
            </template>
          </UPopover>
        </div>
      </div>

      <!-- Text options -->
      <template v-if="showText">
        <div class="control">
<!--          <label class="control-label" for="font-family">Font</label>-->
          <USelect
            id="font-family"
            class="w-18 font-select"
            variant="soft"
            :model-value="style.fontFamily"
            :items="fontFamilies"
            label-key="label"
            portal="#simpleWb_box"
            value-key="value"
            @update:model-value="patch({ fontFamily: $event })"
          />
        </div>
        <div class="control">
<!--          <label class="control-label" for="font-size">Size</label>-->
          <USelect
            id="font-size"
            class="w-18"
            variant="soft"
            portal="#simpleWb_box"
            :model-value="style.fontSize"
            :items="fontSizes"
            label-key="label"
            value-key="value"
            @update:model-value="patch({ fontSize: $event })"
          />
        </div>
        <div class="control">
<!--          <span class="control-label">Format</span>-->
          <div class="button-group">
            <button
              type="button"
              class="mini-button mini-button--square"
              :class="{ 'is-on': style.fontWeight === 'bold' }"
              :aria-pressed="style.fontWeight === 'bold'"
              aria-label="Bold"
              @click="patch({ fontWeight: style.fontWeight === 'bold' ? 'normal' : 'bold' })"
            >
              <strong>B</strong>
            </button>
            <button
              type="button"
              class="mini-button mini-button--square"
              :class="{ 'is-on': style.fontStyle === 'italic' }"
              :aria-pressed="style.fontStyle === 'italic'"
              aria-label="Italic"
              @click="patch({ fontStyle: style.fontStyle === 'italic' ? 'normal' : 'italic' })"
            >
              <em>I</em>
            </button>
          </div>
        </div>
      </template>

      <!-- Eraser size -->
      <div v-if="showEraser" class="control">
<!--        <label class="control-label" for="eraser-width">Eraser</label>-->
        <USelect
          id="eraser-width"
          class="style-control"
          :model-value="style.eraserWidth"
          :items="eraserWidths"
          portal="#simpleWb_box"
          label-key="label"
          value-key="value"
          @update:model-value="patch({ eraserWidth: $event })"
        />
      </div>

      <!-- Opacity — bound to the brush's own value while the brush is active -->
      <div class="control control-wide">
<!--        <span class="control-label">-->
<!--          {{ showBrush ? 'Brush opacity' : 'Opacity' }}-->
<!--          <span class="control-value" data-testid="opacity-value">{{ opacityPercent }}%</span>-->
<!--        </span>-->
        <USlider
          dir="ltr"
          class="opacity-slider"
          data-testid="opacity-slider"
          :model-value="opacityPercent"
          :min="10"
          :max="100"
          :step="5"
          @update:model-value="onOpacity"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.stylebar {
  display: flex;

  gap: 0.35rem;
  padding: 0.5rem 0.65rem 0.6rem;
  /* Shrinkable so it shares the bottom row with the zoom controls; the inner
     control strip scrolls horizontally once space runs out. */
  flex: 0 1 auto;
  min-width: 0;
  max-width: min(780px, 100%);
}

.stylebar-head {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--app-text-muted);
}

.stylebar-title {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.stylebar-controls {
  display: flex;
  align-items: flex-end;
  gap: 0.55rem;
  padding-bottom: 0.15rem;
}

.control {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  flex: 0 0 auto;
}

.control-wide {
  min-width: 70px;
}

.control-label {
  font-size: 0.6875rem;
  font-weight: 500;
  color: var(--app-text-muted);
  white-space: nowrap;
}

.control-value {
  color: var(--app-text);
  font-variant-numeric: tabular-nums;
}

.swatch-trigger,
.mini-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  height: 25px;
  padding: 0 0.5rem;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--app-surface-2);
  color: var(--app-text-muted);
  font-size: 0.75rem;
  cursor: pointer;
  touch-action: manipulation;
}

.swatch-trigger:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.swatch-chip {
  width: 15px;
  height: 15px;
  border-radius: 4px;
  border: 1px solid color-mix(in srgb, var(--app-text) 22%, transparent);
}

.button-group {
  display: flex;
  gap: 0.2rem;
}

.mini-button--square {
  width: 32px;
  padding: 0;
  font-size: 0.8125rem;
}

.mini-button.is-on {
  background: color-mix(in srgb, var(--app-accent) 14%, transparent);
  border-color: color-mix(in srgb, var(--app-accent) 40%, transparent);
  color: var(--app-accent);
}

.opacity-slider {
  width: 100%;
  margin-block: 0.7rem 0.4rem;
}

/* Nuxt UI popovers ship no inner padding, so the palette provides its own. */
.palette-panel {
  padding: 0.65rem;
}

.palette {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.3rem;
  max-width: 196px;
}

.palette-chip {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  border: 2px solid transparent;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--app-text) 18%, transparent);
  cursor: pointer;
}

.palette-chip.is-selected {
  border-color: var(--app-accent);
}

.palette-custom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-top: 0.6rem;
  padding-top: 0.6rem;
  border-top: 1px solid var(--app-border);
  font-size: 0.75rem;
  color: var(--app-text-muted);
}

.palette-custom input {
  width: 42px;
  height: 26px;
  padding: 0;
  border: 1px solid var(--app-border);
  border-radius: 6px;
  background: none;
  cursor: pointer;
}

.font-select {
  min-width: 96px;
}

@media (max-width: 720px) {
  .stylebar {
    padding: 0.45rem 0.5rem 0.5rem;
  }

  .control-wide {
    min-width: 50px;
  }
}
.stylebar-controls  {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding-bottom: 0.15rem;
  flex-wrap: nowrap;
}
.stylebar {
  display: flex;
  flex-direction: row;
  gap: 0.35rem;
  padding: 0.5rem 0.65rem 0.6rem;
  flex: 0 1 auto;
  height: 30px;
  min-width: 0;
  max-width: min(780px, 100%);
  flex-wrap: nowrap;
  align-content: center;
  align-items: center;
}
</style>
