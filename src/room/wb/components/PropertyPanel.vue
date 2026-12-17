<template>
  <aside
    v-if="visible"
    id="property-panel"
    ref="panelRef"
    aria-label="Style Inspector"
    class="fixed z-10 pointer-events-auto transition-opacity duration-100"
    :style="panelPositionStyle"
    @mousedown.stop
    @touchstart.stop
  >
    <div
      class="flex items-center flex-wrap gap-1 px-2 py-1.5 rounded-xl border backdrop-blur-xl shadow-lg max-w-[94vw]"
      id="wbPropertyPanel"
      :class="[
        store.isDark
          ? 'bg-slate-900/95 border-slate-700/90 text-slate-100 shadow-black/50'
          : 'bg-white/96 border-slate-200 text-slate-800 shadow-slate-900/12'
      ]"
    >
      <!-- Tool Preset Badge (shown when configuring a selected toolbar creation tool before drawing) -->
      <div
        v-if="isToolPresetMode"
        id="inspector-tool-badge"
        class="px-1.5 h-6 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold uppercase tracking-wider flex items-center mr-0.5"
      >
        {{ activeToolLabel }}
      </div>

      <!-- 1. Fill Color Picker Dropdown (Shapes, Cards, Text) -->
      <UPopover v-if="hasFill"  portal="#wbBox" :content="{ side: 'bottom', sideOffset: 6 }" :ui="{ content: 'z-11' }"  >
        <UTooltip :text="isCard ? 'Card Body Fill' : isText ? 'Text Color' : 'Fill Color'">
          <button
            id="inspector-fill-btn"
            type="button"
            class="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-600 flex items-center justify-center relative overflow-hidden hover:scale-105 transition-transform"
            :style="{ backgroundColor: currentFill === 'transparent' ? 'transparent' : currentFill }"
          >
            <span
              v-if="currentFill === 'transparent'"
              class="w-full h-0.5 bg-rose-500 rotate-45 block"
            />
          </button>
        </UTooltip>
        <template #content>
          <div
            class="p-2 rounded-xl border shadow-lg w-44 "
            :class="store.isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
          >
            <div class="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              {{ isText ? 'Text Color' : 'Fill Color' }}
            </div>
            <div class="grid grid-cols-6 gap-1 mb-2">
              <button
                v-if="!isText"
                type="button"
                title="Transparent"
                class="w-5 h-5 rounded border border-slate-300 dark:border-slate-600 flex items-center justify-center relative"
                @click="applyProp('fill', 'transparent')"
              >
                <span class="w-4 h-0.5 bg-rose-500 rotate-45 block" />
              </button>
              <button
                v-for="swatch in FILL_SWATCHES"
                :key="swatch"
                type="button"
                class="w-5 h-5 rounded border border-black/10 hover:scale-110 transition-transform"
                :style="{ backgroundColor: swatch }"
                @click="applyProp('fill', swatch)"
              />
            </div>
            <input
              type="color"
              :value="currentFill === 'transparent' ? '#ffffff' : currentFill"
              class="w-full h-6 rounded cursor-pointer bg-transparent"
              @input="(e: any) => applyProp('fill', e.target.value)"
            />
          </div>
        </template>
      </UPopover>

      <!-- 2. Card Header Banner Color Dropdown -->
      <UPopover v-if="isCard"  portal="#wbBox" :content="{ side: 'bottom', sideOffset: 6 }" :ui="{ content: 'z-11' }" >
        <UTooltip text="Card Header Color">
          <button
            id="inspector-header-fill-btn"
            type="button"
            class="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-600 flex items-center justify-center hover:scale-105 transition-transform"
            :style="{ backgroundColor: currentHeaderFill }"
          >
            <span class="text-[9px] font-bold text-white drop-shadow">H</span>
          </button>
        </UTooltip>
        <template #content>
          <div
            class="p-2 rounded-xl border shadow-lg w-44"
            :class="store.isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
          >
            <div class="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Header Banner
            </div>
            <div class="grid grid-cols-6 gap-1 mb-2">
              <button
                v-for="swatch in STROKE_SWATCHES"
                :key="swatch"
                type="button"
                class="w-5 h-5 rounded border border-black/10 hover:scale-110 transition-transform"
                :style="{ backgroundColor: swatch }"
                @click="applyProp('headerFill', swatch)"
              />
            </div>
            <input
              type="color"
              :value="currentHeaderFill"
              class="w-full h-6 rounded cursor-pointer bg-transparent"
              @input="(e: any) => applyProp('headerFill', e.target.value)"
            />
          </div>
        </template>
      </UPopover>

      <!-- 3. Stroke Color Picker Dropdown -->
      <UPopover v-if="hasStrokeColor"  portal="#wbBox" :content="{ side: 'bottom', sideOffset: 6 }" :ui="{ content: 'z-11' }">
        <UTooltip text="Stroke / Line Color">
          <button
            id="inspector-stroke-btn"
            type="button"
            class="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-600 flex items-center justify-center hover:scale-105 transition-transform"
          >
            <span
              class="w-3.5 h-3.5 rounded-full ring-2 ring-inset"
              :style="{ backgroundColor: 'transparent', '--tw-ring-color': currentStroke } as any"
            />
          </button>
        </UTooltip>
        <template #content>
          <div
            class="p-2 rounded-xl border shadow-lg w-44"
            :class="store.isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
          >
            <div class="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Stroke Color
            </div>
            <div class="grid grid-cols-6 gap-1 mb-2">
              <button
                v-for="swatch in STROKE_SWATCHES"
                :key="swatch"
                type="button"
                class="w-5 h-5 rounded border border-black/10 hover:scale-110 transition-transform"
                :style="{ backgroundColor: swatch }"
                @click="applyStrokeColor(swatch)"
              />
            </div>
            <input
              type="color"
              :value="currentStroke"
              class="w-full h-6 rounded cursor-pointer bg-transparent"
              @input="(e: any) => applyStrokeColor(e.target.value)"
            />
          </div>
        </template>
      </UPopover>

      <!-- 4. STROKE SIZE DROPDOWN (1px, 2px, 4px, 8px, 16px, 24px) -->
      <UPopover v-if="hasStroke" v-model:open="strokeMenuOpen"  portal="#wbBox" :content="{ side: 'bottom', sideOffset: 6 }" :ui="{ content: 'z-11' }">
        <UTooltip :text="`Stroke Size: ${Math.round(currentStrokeWidth)}px`">
          <button
            id="inspector-stroke-size-dropdown"
            type="button"
            class="px-1.5 h-6 rounded-md flex items-center gap-1 text-[11px] font-mono font-semibold border-l border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span
              class="w-3 rounded-full bg-current block"
              :style="{ height: `${Math.min(7, Math.max(1.5, currentStrokeWidth * 0.45))}px` }"
            />
            <span>{{ Math.round(currentStrokeWidth) }}px</span>
            <ChevronDown class="w-3 h-3 opacity-70" />
          </button>
        </UTooltip>

        <template #content>
          <div
            id="dropdown-stroke-sizes"
            class="p-1.5 rounded-xl border shadow-lg min-w-[136px] flex flex-col gap-0.5"
            :class="store.isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          >
            <div class="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Stroke Size
            </div>
            <button
              v-for="size in STROKE_SIZES"
              :key="size"
              :id="`stroke-size-${size}`"
              type="button"
              class="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
              :class="[
                Math.round(currentStrokeWidth) === size
                  ? 'bg-indigo-600 text-white'
                  : store.isDark
                    ? 'hover:bg-slate-800 text-slate-200'
                    : 'hover:bg-slate-100 text-slate-700'
              ]"
              @click="selectStrokeSize(size)"
            >
              <span class="font-mono">{{ size }}px</span>
              <span
                class="w-12 rounded-full bg-current block"
                :style="{ height: `${Math.min(12, Math.max(1, size * 0.5))}px` }"
              />
            </button>
          </div>
        </template>
      </UPopover>


      <UPopover v-if="hasBrush" v-model:open="brushMenuOpen"  portal="#wbBox" :content="{ side: 'bottom', sideOffset: 6 }" :ui="{ content: 'z-11' }">
        <UTooltip :text="`brush Size: ${Math.round(currentBrushWidth)}px`">
          <button
              id="inspector-stroke-size-dropdown"
              type="button"
              class="px-1.5 h-6 rounded-md flex items-center gap-1 text-[11px] font-mono font-semibold border-l border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span
                class="w-3 rounded-full bg-current block"
                :style="{ height: `${Math.min(7, Math.max(1.5, currentBrushWidth * 0.45))}px` }"
            />
            <span>{{ Math.round(currentBrushWidth) }}px</span>
            <ChevronDown class="w-3 h-3 opacity-70" />
          </button>
        </UTooltip>

        <template #content>
          <div
              id="dropdown-stroke-sizes"
              class="p-1.5 rounded-xl border shadow-lg min-w-[136px] flex flex-col gap-0.5"
              :class="store.isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          >
            <div class="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Stroke Size
            </div>
            <button
                v-for="size in STROKE_SIZES"
                :key="size"
                :id="`stroke-size-${size}`"
                type="button"
                class="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
                :class="[
                Math.round(currentBrushWidth) === size
                  ? 'bg-indigo-600 text-white'
                  : store.isDark
                    ? 'hover:bg-slate-800 text-slate-200'
                    : 'hover:bg-slate-100 text-slate-700'
              ]"
                @click="selectBrushSize(size)"
            >
              <span class="font-mono">{{ size }}px</span>
              <span
                  class="w-12 rounded-full bg-current block"
                  :style="{ height: `${Math.min(12, Math.max(1, size * 0.5))}px` }"
              />
            </button>
          </div>
        </template>
      </UPopover>
      <!-- 5. FONT SIZE & TEXT ALIGNMENT DROPDOWN -->
      <UPopover v-if="hasFontAndAlign"  portal="#wbBox" v-model:open="typographyMenuOpen" :content="{ side: 'bottom', sideOffset: 6 }" :ui="{ content: 'z-11' }">
        <UTooltip text="Font Size & Text Alignment">
          <button
            id="inspector-typography-dropdown"
            type="button"
            class="px-1.5 h-6 rounded-md flex items-center gap-1 text-[11px] font-semibold border-l border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Type class="w-3.5 h-3.5" />
            <span class="font-mono text-[10px]">{{ currentFontSize }}</span>
            <ChevronDown class="w-3 h-3 opacity-70" />
          </button>
        </UTooltip>

        <template #content>
          <div
            id="dropdown-typography"
            class="p-2.5 rounded-xl border shadow-lg w-52 flex flex-col gap-2.5"
            :class="store.isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          >
            <!-- Font Size Section -->
            <div>
              <div class="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                <span>Font Size</span>
                <span class="font-mono text-indigo-500">{{ currentFontSize }}px</span>
              </div>
              <div class="grid grid-cols-4 gap-1 mb-1.5">
                <button
                  v-for="fs in FONT_SIZE_PRESETS"
                  :key="fs"
                  :id="`font-size-${fs}`"
                  type="button"
                  class="py-1 rounded-md text-[11px] font-mono font-medium transition-colors"
                  :class="[
                    currentFontSize === fs
                      ? 'bg-indigo-600 text-white'
                      : store.isDark
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  ]"
                  @click="applyProp('fontSize', fs)"
                >
                  {{ fs }}
                </button>
              </div>
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  class="flex-1 py-1 rounded-md text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  @click="applyProp('fontSize', Math.max(10, currentFontSize - 2))"
                >
                  A-
                </button>
                <button
                  type="button"
                  class="flex-1 py-1 rounded-md text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  @click="applyProp('fontSize', Math.min(72, currentFontSize + 2))"
                >
                  A+
                </button>
              </div>
            </div>

            <div class="h-px bg-slate-200 dark:bg-slate-700" />

            <!-- Text Alignment Section -->
            <div>
              <div class="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Text Alignment
              </div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  id="align-left"
                  type="button"
                  title="Align Left"
                  class="py-1.5 rounded-md flex items-center justify-center gap-1 text-xs font-medium transition-colors"
                  :class="[
                    currentAlign === 'left'
                      ? 'bg-indigo-600 text-white'
                      : store.isDark
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  ]"
                  @click="applyProp('align', 'left')"
                >
                  <AlignLeft class="w-3.5 h-3.5" />
                </button>
                <button
                  id="align-center"
                  type="button"
                  title="Align Center"
                  class="py-1.5 rounded-md flex items-center justify-center gap-1 text-xs font-medium transition-colors"
                  :class="[
                    currentAlign === 'center'
                      ? 'bg-indigo-600 text-white'
                      : store.isDark
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  ]"
                  @click="applyProp('align', 'center')"
                >
                  <AlignCenter class="w-3.5 h-3.5" />
                </button>
                <button
                  id="align-right"
                  type="button"
                  title="Align Right"
                  class="py-1.5 rounded-md flex items-center justify-center gap-1 text-xs font-medium transition-colors"
                  :class="[
                    currentAlign === 'right'
                      ? 'bg-indigo-600 text-white'
                      : store.isDark
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  ]"
                  @click="applyProp('align', 'right')"
                >
                  <AlignRight class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </template>
      </UPopover>

      <!-- Quick Edit Caption / Card Title+Body / Text Buttons (only when an existing object is selected) -->
      <div
        v-if="!isToolPresetMode && singleSelected && (isBasicShape || isCard || isFrame || singleSelected.type === 'text')"
        class="flex items-center gap-0.5 px-1 border-l border-slate-200 dark:border-slate-700"
      >
        <UTooltip v-if="isBasicShape"  portal="#wbBox" text="Edit Caption (or Double-Click Shape)">
          <button
            id="inspector-edit-caption"
            type="button"
            class="px-1.5 h-6 rounded-md text-[11px] font-medium flex items-center gap-1 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20"
            @click="emit('edit-field', { id: singleSelected.id, field: 'caption' })"
          >
            <MessageSquareText class="w-3 h-3" />
            <span>Caption</span>
          </button>
        </UTooltip>

        <UTooltip v-else-if="singleSelected.type === 'text'"  portal="#wbBox" text="Edit Text">
          <button
            id="inspector-edit-text"
            type="button"
            class="px-1.5 h-6 rounded-md text-[11px] font-medium flex items-center gap-1 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20"
            @click="emit('edit-field', { id: singleSelected.id, field: 'text' })"
          >
            <MessageSquareText class="w-3 h-3" />
            <span>Edit</span>
          </button>
        </UTooltip>

        <template v-else-if="isFrame">
          <UTooltip text="Rename Frame (or Double-Click Title)">
            <button
              id="inspector-edit-frame-title"
              type="button"
              class="px-1.5 h-6 rounded-md text-[11px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20"
              @click="emit('edit-field', { id: singleSelected.id, field: 'frame-title' })"
            >
              Title
            </button>
          </UTooltip>
          <UTooltip text="Zoom to Frame">
            <button
              id="inspector-zoom-frame"
              type="button"
              class="px-1.5 h-6 rounded-md text-[11px] font-medium flex items-center gap-1 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20"
              @click="store.zoomToObject(singleSelected.id)"
            >
              <Focus class="w-3 h-3" />
              <span>Zoom</span>
            </button>
          </UTooltip>
        </template>

        <template v-else-if="isCard">
          <UTooltip  portal="#wbBox" text="Edit Card Title">
            <button
              id="inspector-edit-card-title"
              type="button"
              class="px-1.5 h-6 rounded-md text-[11px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20"
              @click="emit('edit-field', { id: singleSelected.id, field: 'card-title' })"
            >
              Title
            </button>
          </UTooltip>
          <UTooltip text="Edit Card Body">
            <button
              id="inspector-edit-card-body"
              type="button"
              class="px-1.5 h-6 rounded-md text-[11px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20"
              @click="emit('edit-field', { id: singleSelected.id, field: 'card-body' })"
            >
              Body
            </button>
          </UTooltip>
        </template>
      </div>

      <!-- 6. SMART CONNECTOR SPECIFIC CONTROLS: pointerAtBeginning & pointerAtEnding + Curved/Dashed -->
      <div
        v-if="hasConnectorSelected"
        id="connector-inspector-controls"
        class="flex items-center gap-0.5 px-1 border-l border-slate-200 dark:border-slate-700"
      >
        <UTooltip text="pointerAtBeginning (Start Arrowhead)">
          <button
            id="btn-pointer-beginning"
            type="button"
            class="px-1.5 h-6 rounded-md text-[11px] font-medium flex items-center gap-0.5 transition-colors"
            :class="[
              connectorPointerBeginning
                ? 'bg-indigo-600 text-white'
                : store.isDark
                  ? 'hover:bg-slate-800 text-slate-300'
                  : 'hover:bg-slate-100 text-slate-600'
            ]"
            @click="applyProp('pointerAtBeginning', !connectorPointerBeginning)"
          >
            <ArrowLeft class="w-3.5 h-3.5" />
            <span class="text-[10px]">Start</span>
          </button>
        </UTooltip>

        <UTooltip text="pointerAtEnding (End Arrowhead)">
          <button
            id="btn-pointer-ending"
            type="button"
            class="px-1.5 h-6 rounded-md text-[11px] font-medium flex items-center gap-0.5 transition-colors"
            :class="[
              connectorPointerEnding
                ? 'bg-indigo-600 text-white'
                : store.isDark
                  ? 'hover:bg-slate-800 text-slate-300'
                  : 'hover:bg-slate-100 text-slate-600'
            ]"
            @click="applyProp('pointerAtEnding', !connectorPointerEnding)"
          >
            <span class="text-[10px]">End</span>
            <ArrowRight class="w-3.5 h-3.5" />
          </button>
        </UTooltip>

        <UTooltip text="Toggle Curved / Straight Line">
          <button
            id="btn-connector-curved"
            type="button"
            class="w-6 h-6 rounded-md flex items-center justify-center transition-colors"
            :class="[
              connectorCurved
                ? 'bg-indigo-600 text-white'
                : store.isDark
                  ? 'hover:bg-slate-800 text-slate-300'
                  : 'hover:bg-slate-100 text-slate-600'
            ]"
            @click="applyProp('curved', !connectorCurved)"
          >
            <Spline class="w-3.5 h-3.5" />
          </button>
        </UTooltip>

        <UTooltip text="Toggle Dashed Line">
          <button
            id="btn-connector-dashed"
            type="button"
            class="w-6 h-6 rounded-md flex items-center justify-center transition-colors text-[10px] font-mono font-bold"
            :class="[
              connectorDashed
                ? 'bg-indigo-600 text-white'
                : store.isDark
                  ? 'hover:bg-slate-800 text-slate-300'
                  : 'hover:bg-slate-100 text-slate-600'
            ]"
            @click="applyProp('dashed', !connectorDashed)"
          >
            --
          </button>
        </UTooltip>
      </div>

      <!-- 7. Opacity Slider Dropdown -->
      <UPopover  portal="#wbBox" :content="{ side: 'bottom', sideOffset: 6 }" :ui="{ content: 'z-11' }">
        <UTooltip :text="`Opacity: ${Math.round(currentOpacity * 100)}%`">
          <button
            id="inspector-opacity-btn"
            type="button"
            class="px-1.5 h-6 rounded-md text-[10px] font-mono font-semibold border-l border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {{ Math.round(currentOpacity * 100) }}%
          </button>
        </UTooltip>
        <template #content>
          <div
            class="px-3 py-2 rounded-xl border shadow-lg w-44 flex items-center gap-2"
            :class="store.isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          >
            <span class="text-[11px] font-medium shrink-0">Opacity</span>
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              :value="Math.round(currentOpacity * 100)"
              class="w-full accent-indigo-600 cursor-pointer"
              @input="(e: any) => applyOpacity(Number(e.target.value) / 100)"
            />
          </div>
        </template>
      </UPopover>

      <!-- 8. LAYER ORDER (Z-ORDER) DROPDOWN + Duplicate & Delete (only when object(s) are selected) -->
      <div
        v-if="!isToolPresetMode"
        class="flex items-center gap-0.5 pl-1 border-l border-slate-200 dark:border-slate-700"
      >
        <UPopover v-model:open="layerMenuOpen"  portal="#wbBox" :content="{ side: 'bottom', sideOffset: 6 }" :ui="{ content: 'z-11' }">
          <UTooltip text="Layer Order (Z-Order)">
            <button
              id="inspector-layer-dropdown"
              type="button"
              class="px-1.5 h-6 rounded-md flex items-center gap-0.5 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Layers class="w-3.5 h-3.5" />
              <ChevronDown class="w-3 h-3 opacity-70" />
            </button>
          </UTooltip>

          <template #content>
            <div
              id="dropdown-layer-order"
              class="p-1.5 rounded-xl border shadow-lg min-w-[162px] flex flex-col gap-0.5"
              :class="store.isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            >
              <div class="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Layer Order
              </div>
              <button
                id="btn-bring-front"
                type="button"
                class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
                :class="store.isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'"
                @click="runLayerAction('front')"
              >
                <BringToFront class="w-3.5 h-3.5 text-indigo-500" />
                Bring to Front
              </button>
              <button
                id="btn-bring-forward"
                type="button"
                class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
                :class="store.isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'"
                @click="runLayerAction('forward')"
              >
                <ArrowUp class="w-3.5 h-3.5 text-indigo-500" />
                Bring Forward
              </button>
              <button
                id="btn-send-backward"
                type="button"
                class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
                :class="store.isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'"
                @click="runLayerAction('backward')"
              >
                <ArrowDown class="w-3.5 h-3.5 text-slate-500" />
                Send Backward
              </button>
              <button
                id="btn-send-back"
                type="button"
                class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
                :class="store.isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'"
                @click="runLayerAction('back')"
              >
                <SendToBack class="w-3.5 h-3.5 text-slate-500" />
                Send to Back
              </button>
            </div>
          </template>
        </UPopover>
        <UTooltip text="Wrap Selection in Frame (Ctrl+Alt+F)">
          <button
              id="btn-frame-selection"
              type="button"
              class="w-6 h-6 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
              @click="store.frameSelection()"
          >
            <Frame class="w-3.5 h-3.5" />
          </button>
        </UTooltip>

<!--        <UTooltip text="Copy (Ctrl+C)">
          <button
              id="btn-copy"
              type="button"
              class="w-6 h-6 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
              @click="store.copySelectionToClipboard()"
          >
            <ClipboardCopy class="w-3.5 h-3.5" />
          </button>
        </UTooltip>

        <UTooltip text="Cut (Ctrl+X)">
          <button
              id="btn-cut"
              type="button"
              class="w-6 h-6 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
              @click="store.cutSelectionToClipboard()"
          >
            <Scissors class="w-3.5 h-3.5" />
          </button>
        </UTooltip>-->

        <UTooltip  portal="#wbBox" text="Duplicate (Ctrl+D)">
          <button
            id="btn-duplicate"
            type="button"
            class="w-6 h-6 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
            @click="store.duplicateSelected()"
          >
            <CopyPlus class="w-3.5 h-3.5" />
          </button>
        </UTooltip>

        <UTooltip text="Delete (Del)">
          <button
            id="btn-delete"
            type="button"
            class="w-6 h-6 rounded-md flex items-center justify-center text-rose-500 hover:bg-rose-500/15"
            @click="store.deleteObjects([...store.selectedIds])"
          >
            <Trash2 class="w-3.5 h-3.5" />
          </button>
        </UTooltip>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BringToFront,
  ChevronDown,
  ClipboardCopy,
  CopyPlus,
  Focus,
  Frame,
  Layers,
  MessageSquareText,
  Scissors,
  SendToBack,
  Spline,
  Trash2,
  Type
} from 'lucide-vue-next'
import { useWhiteboardStore } from '../stores/whiteboard'
import type { BoardObject, CardObject, ConnectorObject, TextAlign, ToolType } from '../types/whiteboard'
import { getObjectWorldBounds } from '../utils/geometry'

const emit = defineEmits<{
  (e: 'edit-field', payload: { id: string; field: 'caption' | 'card-title' | 'card-body' | 'text' | 'frame-title' }): void
}>()

const store = useWhiteboardStore()
const panelRef = ref<HTMLElement | null>(null)

const strokeMenuOpen = ref(false)
const brushMenuOpen = ref(false)
const typographyMenuOpen = ref(false)
const layerMenuOpen = ref(false)

// Exact required stroke sizes: 1px, 2px, 4px, 8px, 16px, 24px
const STROKE_SIZES = [1, 2,3, 4, 8, 16, 24,36]
const FONT_SIZE_PRESETS = [12, 14, 16, 20, 24, 32, 40, 48]

const CREATION_TOOLS_WITH_STYLE: ToolType[] = [
  'rectangle',
  'ellipse',
  'diamond',
  'triangle',
  'line',
  'card',
  'connector',
  'text',
  'pen',
  'brush'
]

const FILL_SWATCHES = [
  '#ffffff', '#f8fafc', '#fef3c7', '#fde68a', '#dcfce7', '#bbf7d0',
  '#dbeafe', '#e0e7ff', '#ede9fe', '#fce7f3', '#fee2e2', '#1e293b',
  '#334155', '#4f46e5', '#0ea5e9', '#10b981', '#f59e0b'
]

const STROKE_SWATCHES = [
  '#0f172a', '#475569', '#64748b', '#ef4444', '#f97316', '#d97706',
  '#16a34a', '#0d9488', '#0284c7', '#2563eb', '#4f46e5', '#7c3aed',
  '#db2777', '#e11d48', '#ffffff', '#94a3b8', '#22c55e', '#eab308'
]

// Tool preset mode: user clicked a creation tool in whiteboard-toolbar (and no object is currently selected)
const isToolPresetMode = computed(() => {
  return (
    !store.readOnly &&
    store.selectedObjects.length === 0 &&
    CREATION_TOOLS_WITH_STYLE.includes(store.activeTool)
  )
})

const visible = computed(() => {
  if (store.readOnly || store.editingState || store.isInteracting) return false
  return store.selectedObjects.length > 0 || isToolPresetMode.value
})

const activeToolLabel = computed(() => {
  const map: Record<string, string> = {
    rectangle: 'Rect',
    ellipse: 'Ellipse',
    diamond: 'Diamond',
    triangle: 'Triangle',
    line: 'Line',
    card: 'Card',
    connector: 'Connector',
    text: 'Text',
    pen: 'Pen',
    brush: 'Brush'
  }
  return map[store.activeTool] || store.activeTool
})

const firstObj = computed<BoardObject | null>(() => store.selectedObjects[0] ?? null)
const singleSelected = computed<BoardObject | null>(() =>
  store.selectedObjects.length === 1 ? store.selectedObjects[0] : null
)

// Effective target type(s) whether inspecting selected objects OR active toolbar creation tool
const effectiveTypes = computed<string[]>(() => {
  if (isToolPresetMode.value) return [store.activeTool]
  return store.selectedObjects.map((o) => o.type)
})

const isBasicShape = computed(() =>
  effectiveTypes.value.length === 1 &&
  ['rectangle', 'ellipse', 'diamond', 'triangle'].includes(effectiveTypes.value[0])
)
const isCard = computed(() =>
  effectiveTypes.value.length === 1 && effectiveTypes.value[0] === 'card'
)
const isFrame = computed(() =>
  effectiveTypes.value.length === 1 && effectiveTypes.value[0] === 'frame'
)
const isText = computed(() =>
  effectiveTypes.value.length > 0 && effectiveTypes.value.every((t) => t === 'text')
)

const hasFill = computed(() =>
  effectiveTypes.value.some((t) =>
    ['rectangle', 'ellipse', 'diamond', 'triangle', 'card', 'text', 'frame'].includes(t)
  )
)

const hasStroke = computed(() =>
  effectiveTypes.value.some((t) => t !== 'text' && t!=='brush')
)
const hasStrokeColor = computed(() =>
    effectiveTypes.value.some((t) => t !== 'text' )
)

const hasBrush = computed(() =>
    effectiveTypes.value.some((t) => t == 'brush')
)
const hasFontAndAlign = computed(() =>
  effectiveTypes.value.some((t) =>
    ['rectangle', 'ellipse', 'diamond', 'triangle', 'card', 'text'].includes(t)
  )
)

const hasConnectorSelected = computed(() =>
  effectiveTypes.value.some((t) => t === 'connector')
)

// Current values read either from selected object OR from store.defaultStyle in tool preset mode
const currentFill = computed(() => {
  if (isToolPresetMode.value) {
    if (store.activeTool === 'card' && store.defaultStyle.fill === '#e0e7ff') return '#ffffff'
    if (store.activeTool === 'text' && store.defaultStyle.fill === '#e0e7ff') {
      return store.isDark ? '#f8fafc' : '#0f172a'
    }
    return store.defaultStyle.fill || '#ffffff'
  }
  return firstObj.value?.fill || '#ffffff'
})

const currentHeaderFill = computed(() => {
  if (isToolPresetMode.value) return store.defaultStyle.headerFill || '#4f46e5'
  return firstObj.value?.type === 'card' ? (firstObj.value as CardObject).headerFill : '#4f46e5'
})

const currentStroke = computed(() => {
  if (isToolPresetMode.value) return store.defaultStyle.stroke || '#4f46e5'
  return firstObj.value?.stroke || '#4f46e5'
})

const currentStrokeWidth = computed(() => {
  if (isToolPresetMode.value) return store.defaultStyle.strokeWidth ?? 2
  return firstObj.value?.strokeWidth ?? 2
})

const currentBrushWidth = computed(() => {
  if (isToolPresetMode.value) return store.defaultStyle.brushWidth ?? 8
  return firstObj.value?.strokeWidth ?? 8//gggg
})

const currentOpacity = computed(() => {
  if (isToolPresetMode.value) {
    return store.activeTool === 'connector'
      ? (store.defaultStyle.connectorOpacity ?? 0.5)
      : (store.defaultStyle.opacity ?? 1)
  }
  return firstObj.value?.opacity ?? 1
})

const currentFontSize = computed(() => {
  if (isToolPresetMode.value) return store.defaultStyle.fontSize ?? 16
  return (firstObj.value as any)?.fontSize ?? 16
})

const currentAlign = computed<TextAlign>(() => {
  if (isToolPresetMode.value) return store.defaultStyle.align || 'center'
  const obj = firstObj.value as any
  if (!obj) return 'center'
  if (obj.align) return obj.align
  return obj.type === 'card' || obj.type === 'text' ? 'left' : 'center'
})

const firstConnector = computed<ConnectorObject | null>(() => {
  const found = store.selectedObjects.find((o) => o.type === 'connector')
  return (found as ConnectorObject) || null
})

const connectorPointerBeginning = computed(() =>
  isToolPresetMode.value
    ? Boolean(store.defaultStyle.pointerAtBeginning)
    : Boolean(firstConnector.value?.pointerAtBeginning)
)
const connectorPointerEnding = computed(() =>
  isToolPresetMode.value
    ? Boolean(store.defaultStyle.pointerAtEnding)
    : Boolean(firstConnector.value?.pointerAtEnding)
)
const connectorCurved = computed(() =>
  isToolPresetMode.value
    ? Boolean(store.defaultStyle.curved)
    : Boolean(firstConnector.value?.curved)
)
const connectorDashed = computed(() =>
  isToolPresetMode.value
    ? Boolean(store.defaultStyle.dashed)
    : Boolean(firstConnector.value?.dashed)
)

/**
 * Position the compact Style Inspector:
 * 1. If in Tool Preset Mode (user selected a tool in top whiteboard-toolbar), dock cleanly right below the top toolbar!
 * 2. If object(s) are selected on canvas, float directly ABOVE (top) or BELOW (bottom) the selected object!
 */
const panelPositionStyle = computed(() => {
  if (isToolPresetMode.value) {
    return {
      left: '50%',
      top: '64px',
      transform: 'translateX(-50%)'
    }
  }

  if (store.selectedObjects.length === 0) {
    return { left: '-9999px', top: '-9999px' }
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const obj of store.selectedObjects) {
    const b = getObjectWorldBounds(obj, store.objectsMap)
    if (b.x < minX) minX = b.x
    if (b.y < minY) minY = b.y
    if (b.x + b.width > maxX) maxX = b.x + b.width
    if (b.y + b.height > maxY) maxY = b.y + b.height
  }

  const scale = store.viewport.scale
  const screenLeft = minX * scale + store.viewport.x
  const screenRight = maxX * scale + store.viewport.x
  const screenTop = minY * scale + store.viewport.y
  const screenBottom = maxY * scale + store.viewport.y
  const centerX = (screenLeft + screenRight) / 2

  const panelW = panelRef.value?.offsetWidth || 320
  const panelH = panelRef.value?.offsetHeight || 40
  const topToolbarFloor = 68 // Avoid overlapping the fixed top whiteboard-toolbar!
  const gap = 14

  let top = screenTop - panelH - gap
  if (top < topToolbarFloor) {
    top = screenBottom + gap + 18
  }
  top = Math.min(store.stageSize.height - panelH - 12, Math.max(topToolbarFloor, top))

  const halfW = panelW / 2
  const clampedCenterX = Math.min(
    store.stageSize.width - halfW - 12,
    Math.max(halfW + 12, centerX)
  )

  return {
    left: `${Math.round(clampedCenterX)}px`,
    top: `${Math.round(top)}px`,
    transform: 'translateX(-50%)'
  }
})

function selectStrokeSize(size: number) {
  applyProp('strokeWidth', size)
  strokeMenuOpen.value = false
}
function selectBrushSize(size: number) {
  applyProp('brushWidth', size)
  brushMenuOpen.value = false
}

function runLayerAction(which: 'front' | 'forward' | 'backward' | 'back') {
  if (which === 'front') store.bringToFront()
  else if (which === 'forward') store.bringForward()
  else if (which === 'backward') store.sendBackward()
  else if (which === 'back') store.sendToBack()
  layerMenuOpen.value = false
}

function applyOpacity(val: number) {
  if (isToolPresetMode.value) {
    if (store.activeTool === 'connector') {
      store.defaultStyle.connectorOpacity = val
    } else {
      store.defaultStyle.opacity = val
    }
    return
  }
  applyProp('opacity', val)
}

function applyProp(key: string, value: any) {
  if (isToolPresetMode.value) {
    ;(store.defaultStyle as any)[key] = value
    return
  }
  if(key=='brushWidth'){
    key = 'strokeWidth'
  }

  const patches = store.selectedObjects.map((o) => ({
    id: o.id,
    patch: { [key]: value } as Partial<BoardObject>
  }))
  store.updateMultipleObjects(patches, { label: `Change ${key}` })
}

function applyStrokeColor(color: string) {
  if (isToolPresetMode.value) {
    store.defaultStyle.stroke = color
    return
  }

  const patches = store.selectedObjects.map((o) => {
    if (o.type === 'connector') {
      return { id: o.id, patch: { stroke: color, fill: color } as Partial<BoardObject> }
    }
    return { id: o.id, patch: { stroke: color } as Partial<BoardObject> }
  })
  store.updateMultipleObjects(patches, { label: 'Change stroke color' })
}
</script>
