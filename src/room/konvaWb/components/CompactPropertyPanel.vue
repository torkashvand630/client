<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useWhiteboard } from '../composables/useWhiteboard'
import { getElementBounds } from '../utils/geometry'
import type { ConnectorRouteType, CardElement, BoxElement } from '../types/whiteboard'
import {
  PaintBucket,
  SlidersHorizontal,
  Workflow,
  Type,
  Layers,
  Copy,
  Trash2,
  BringToFront,
  SendToBack,
  ArrowUp,
  ArrowDown,
  AlignLeft,
  AlignCenter,
  AlignRight,
  CornerDownRight,
  Spline,
  MoveUpRight,
  ArrowLeft,
  ArrowRight,
  FileText
} from 'lucide-vue-next'

type PopoverSection = 'stroke' | 'fill' | 'style' | 'connector' | 'text' | 'content' | 'layers'

const {
  selectedElements,
  activeTool,
  isReadOnly,
  viewport,
  defaultStroke,
  defaultFill,
  defaultStrokeWidth,
  defaultOpacity,
  defaultFontSize,
  defaultConnectorRoute,
  defaultConnectorOpacity,
  defaultConnectorStartArrow,
  defaultConnectorEndArrow,
  duplicateSelected,
  deleteSelected,
  bringToFront,
  sendToBack,
  bringForward,
  sendBackward,
  updateSelectedStyle
} = useWhiteboard()

const strokePalette = [
  'transparent',
  '#0f172a',
  '#f8fafc',
  '#4f46e5',
  '#2563eb',
  '#059669',
  '#d97706',
  '#e11d48',
  '#7c3aed'
]

const fillPalette = [
  'transparent',
  '#ffffff',
  '#eef2ff',
  '#dbeafe',
  '#d1fae5',
  '#fef3c7',
  '#ffe4e6',
  '#f3e8ff',
  '#0f172a'
]

const strokeWidths = [1.5, 2.5, 4, 7]

const openSection = ref<PopoverSection | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const barRef = ref<HTMLElement | null>(null)

const winWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 390)
const winHeight = ref(typeof window !== 'undefined' ? window.innerHeight : 844)
const barWidth = ref(210)
const barHeight = ref(36)
let barResizeObserver: ResizeObserver | null = null

function measureBar() {
  if (!barRef.value) return
  const rect = barRef.value.getBoundingClientRect()
  if (rect.width > 0) barWidth.value = rect.width
  if (rect.height > 0) barHeight.value = rect.height
}

function handleWindowResize() {
  winWidth.value = window.innerWidth
  winHeight.value = window.innerHeight
  measureBar()
}

const isVisible = computed(() => {
  if (isReadOnly.value) return false
  if (selectedElements.value.length > 0) return true
  return (
    activeTool.value !== 'select' &&
    activeTool.value !== 'hand' &&
    activeTool.value !== 'eraser'
  )
})

watch(
  [() => selectedElements.value.map((e) => e.id).join(','), activeTool, isReadOnly],
  () => {
    openSection.value = null
    nextTick(measureBar)
  }
)

watch(barRef, (el) => {
  if (barResizeObserver) {
    barResizeObserver.disconnect()
    barResizeObserver = null
  }
  if (el && typeof ResizeObserver !== 'undefined') {
    barResizeObserver = new ResizeObserver(() => measureBar())
    barResizeObserver.observe(el)
    measureBar()
  }
})

/**
 * Computes the screen-space bounding box of currently selected elements
 * so #compact-property-panel can float right at the top or bottom near the selection.
 */
const selectionScreenRect = computed(() => {
  if (selectedElements.value.length === 0) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const el of selectedElements.value) {
    const b = getElementBounds(el)
    if (b.x < minX) minX = b.x
    if (b.y < minY) minY = b.y
    if (b.x + b.width > maxX) maxX = b.x + b.width
    if (b.y + b.height > maxY) maxY = b.y + b.height
  }

  const { x: vx, y: vy, scale } = viewport.value
  return {
    left: vx + minX * scale,
    top: vy + minY * scale,
    right: vx + maxX * scale,
    bottom: vy + maxY * scale,
    centerX: vx + ((minX + maxX) / 2) * scale
  }
})

const floatingLayout = computed(() => {
  const rect = selectionScreenRect.value
  if (!rect) return null

  const hasRotationHandle =
    !(
      selectedElements.value.length === 1 &&
      selectedElements.value[0]?.type === 'smart-connector'
    ) &&
    selectedElements.value.some(
      (el) => el.type !== 'smart-connector' || (!el.startBindingId && !el.endBindingId)
    )

  const topGap = hasRotationHandle ? 52 : 14
  const bottomGap = 14
  const isDesktop = winWidth.value >= 768
  const topSafe = 68
  const bottomSafe = Math.max(topSafe + 60, winHeight.value - (isDesktop ? 20 : 68))
  const leftMargin = isDesktop ? 76 : 8
  const rightMargin = 12

  const bW = Math.min(barWidth.value || 210, winWidth.value - leftMargin - rightMargin)
  const bH = barHeight.value || 36

  const candidateTopY = rect.top - topGap - bH
  const candidateBottomY = rect.bottom + bottomGap

  let side: 'top' | 'bottom' = 'top'
  let barTop = candidateTopY

  if (candidateTopY >= topSafe && candidateTopY + bH <= bottomSafe) {
    side = 'top'
    barTop = candidateTopY
  } else if (candidateBottomY >= topSafe && candidateBottomY + bH <= bottomSafe) {
    side = 'bottom'
    barTop = candidateBottomY
  } else {
    // Fallback when object spans near both top and bottom edges: pick side with more space & clamp
    const spaceAbove = rect.top - topSafe
    const spaceBelow = bottomSafe - rect.bottom
    if (spaceBelow > spaceAbove) {
      side = 'bottom'
      barTop = Math.min(Math.max(topSafe, candidateBottomY), bottomSafe - bH)
    } else {
      side = 'top'
      barTop = Math.min(Math.max(topSafe, candidateTopY), bottomSafe - bH)
    }
  }

  const halfBarW = bW / 2
  const minCenterX = leftMargin + halfBarW
  const maxCenterX = Math.max(minCenterX, winWidth.value - rightMargin - halfBarW)
  const clampedCenterX = Math.min(maxCenterX, Math.max(minCenterX, rect.centerX))

  // Decide whether an open popover should expand downward or upward from the compact bar
  const estPopoverH = 180
  let popoverDown = false
  if (side === 'bottom') {
    popoverDown = barTop + bH + 8 + estPopoverH <= bottomSafe
  } else {
    popoverDown = barTop - 8 - estPopoverH < topSafe && barTop + bH + 8 + estPopoverH <= bottomSafe + 40
  }

  const popW = Math.min(256, winWidth.value - 16)
  const halfPopW = popW / 2
  let popoverShiftX = 0
  if (clampedCenterX - halfPopW < leftMargin) {
    popoverShiftX = leftMargin - (clampedCenterX - halfPopW)
  } else if (clampedCenterX + halfPopW > winWidth.value - rightMargin) {
    popoverShiftX = winWidth.value - rightMargin - (clampedCenterX + halfPopW)
  }

  return {
    side,
    left: clampedCenterX,
    top: barTop,
    popoverDown,
    popoverShiftX
  }
})

function toggleSection(section: PopoverSection) {
  openSection.value = openSection.value === section ? null : section
}

function handleOutsidePointerDown(e: PointerEvent) {
  if (!openSection.value) return
  const target = e.target as Node | null
  if (panelRef.value && target && !panelRef.value.contains(target)) {
    openSection.value = null
  }
}

onMounted(() => {
  window.addEventListener('pointerdown', handleOutsidePointerDown)
  window.addEventListener('resize', handleWindowResize)
  nextTick(measureBar)
})

onUnmounted(() => {
  window.removeEventListener('pointerdown', handleOutsidePointerDown)
  window.removeEventListener('resize', handleWindowResize)
  if (barResizeObserver) {
    barResizeObserver.disconnect()
    barResizeObserver = null
  }
})

const currentStroke = computed(() => {
  return selectedElements.value[0]?.stroke ?? defaultStroke.value
})

const currentFill = computed(() => {
  return selectedElements.value[0]?.fill ?? defaultFill.value
})

const currentStrokeWidth = computed(() => {
  return selectedElements.value[0]?.strokeWidth ?? defaultStrokeWidth.value
})

const currentOpacity = computed(() => {
  if (selectedElements.value.length > 0) {
    return Math.round((selectedElements.value[0]?.opacity ?? defaultOpacity.value) * 100)
  }
  if (activeTool.value === 'smart-connector') {
    return Math.round(defaultConnectorOpacity.value * 100)
  }
  return Math.round(defaultOpacity.value * 100)
})

const showFillSection = computed(() => {
  if (selectedElements.value.length > 0) {
    return selectedElements.value.some(
      (el) =>
        el.type === 'card' ||
        el.type === 'rectangle' ||
        el.type === 'ellipse' ||
        el.type === 'diamond' ||
        el.type === 'triangle'
    )
  }
  return (
    activeTool.value === 'card' ||
    activeTool.value === 'rectangle' ||
    activeTool.value === 'ellipse' ||
    activeTool.value === 'diamond' ||
    activeTool.value === 'triangle'
  )
})

const showStrokeWidthSection = computed(() => {
  return !hasTextSelected.value || showFillSection.value
})

const hasTextSelected = computed(() => {
  return (
    selectedElements.value.some(
      (el) =>
        el.type === 'text' ||
        el.type === 'card' ||
        el.type === 'rectangle' ||
        el.type === 'ellipse' ||
        el.type === 'diamond' ||
        el.type === 'triangle'
    ) ||
    activeTool.value === 'text' ||
    activeTool.value === 'card' ||
    activeTool.value === 'rectangle' ||
    activeTool.value === 'ellipse' ||
    activeTool.value === 'diamond' ||
    activeTool.value === 'triangle'
  )
})

const singleSelectedCard = computed<CardElement | null>(() => {
  if (selectedElements.value.length !== 1) return null
  const first = selectedElements.value[0]
  return first && first.type === 'card' ? first : null
})

const singleSelectedBox = computed<BoxElement | null>(() => {
  if (selectedElements.value.length !== 1) return null
  const first = selectedElements.value[0]
  return first &&
    (first.type === 'rectangle' ||
      first.type === 'ellipse' ||
      first.type === 'diamond' ||
      first.type === 'triangle')
    ? first
    : null
})

const hasEditableContent = computed(() => {
  return Boolean(singleSelectedCard.value || singleSelectedBox.value)
})

const hasSmartConnector = computed(() => {
  return (
    selectedElements.value.some((el) => el.type === 'smart-connector') ||
    activeTool.value === 'smart-connector'
  )
})

const currentConnectorRoute = computed<ConnectorRouteType>(() => {
  const firstConn = selectedElements.value.find((el) => el.type === 'smart-connector')
  return firstConn && firstConn.type === 'smart-connector'
    ? firstConn.routeType
    : defaultConnectorRoute.value
})

const currentConnectorDashed = computed<boolean>(() => {
  const firstConn = selectedElements.value.find((el) => el.type === 'smart-connector')
  return Boolean(firstConn && firstConn.type === 'smart-connector' && firstConn.dashed)
})

const currentPointerAtBeginning = computed<boolean>(() => {
  const firstConn = selectedElements.value.find((el) => el.type === 'smart-connector')
  if (firstConn && firstConn.type === 'smart-connector') {
    return Boolean(firstConn.startArrowhead)
  }
  return defaultConnectorStartArrow.value
})

const currentPointerAtEnding = computed<boolean>(() => {
  const firstConn = selectedElements.value.find((el) => el.type === 'smart-connector')
  if (firstConn && firstConn.type === 'smart-connector') {
    return firstConn.endArrowhead !== false
  }
  return defaultConnectorEndArrow.value
})

const currentFontSize = computed(() => {
  const firstTextOrShape = selectedElements.value.find(
    (el) =>
      el.type === 'text' ||
      el.type === 'card' ||
      el.type === 'rectangle' ||
      el.type === 'ellipse' ||
      el.type === 'diamond' ||
      el.type === 'triangle'
  )
  if (firstTextOrShape && firstTextOrShape.type === 'text') return firstTextOrShape.fontSize
  if (firstTextOrShape && firstTextOrShape.type === 'card') {
    return firstTextOrShape.fontSize ?? 14
  }
  if (
    firstTextOrShape &&
    (firstTextOrShape.type === 'rectangle' ||
      firstTextOrShape.type === 'ellipse' ||
      firstTextOrShape.type === 'diamond' ||
      firstTextOrShape.type === 'triangle')
  ) {
    return firstTextOrShape.fontSize ?? 16
  }
  if (activeTool.value === 'card') return 14
  if (
    activeTool.value === 'rectangle' ||
    activeTool.value === 'ellipse' ||
    activeTool.value === 'diamond' ||
    activeTool.value === 'triangle'
  ) {
    return 16
  }
  return defaultFontSize.value
})

const currentTextAlign = computed(() => {
  const firstTextOrShape = selectedElements.value.find(
    (el) =>
      el.type === 'text' ||
      el.type === 'card' ||
      el.type === 'rectangle' ||
      el.type === 'ellipse' ||
      el.type === 'diamond' ||
      el.type === 'triangle'
  )
  if (firstTextOrShape && firstTextOrShape.type === 'text') {
    return firstTextOrShape.align ?? 'left'
  }
  if (firstTextOrShape && firstTextOrShape.type === 'card') {
    return firstTextOrShape.align ?? 'left'
  }
  if (
    firstTextOrShape &&
    (firstTextOrShape.type === 'rectangle' ||
      firstTextOrShape.type === 'ellipse' ||
      firstTextOrShape.type === 'diamond' ||
      firstTextOrShape.type === 'triangle')
  ) {
    return firstTextOrShape.align ?? 'center'
  }
  if (
    activeTool.value === 'rectangle' ||
    activeTool.value === 'ellipse' ||
    activeTool.value === 'diamond' ||
    activeTool.value === 'triangle'
  ) {
    return 'center'
  }
  return 'left'
})

function updateCardField(field: 'title' | 'body', value: string) {
  updateSelectedStyle({ [field]: value } as Record<string, unknown>)
}

function updateBoxCaption(value: string) {
  updateSelectedStyle({ caption: value } as Record<string, unknown>)
}

function setStroke(color: string) {
  if (hasTextSelected.value && selectedElements.value.every((el) => el.type === 'text')) {
    updateSelectedStyle({ stroke: color, fill: color })
  } else {
    updateSelectedStyle({ stroke: color })
  }
  openSection.value = null
}

function setFill(color: string) {
  updateSelectedStyle({ fill: color })
  openSection.value = null
}

function setStrokeWidth(w: number) {
  updateSelectedStyle({ strokeWidth: w })
}

function setOpacity(val: number) {
  updateSelectedStyle({ opacity: Math.min(1, Math.max(0.1, val / 100)) })
}

function setFontSize(size: number) {
  updateSelectedStyle({ fontSize: size } as Record<string, unknown>)
}

function setTextAlign(align: 'left' | 'center' | 'right') {
  updateSelectedStyle({ align } as Record<string, unknown>)
}

function setConnectorRoute(routeType: ConnectorRouteType) {
  updateSelectedStyle({ routeType } as Record<string, unknown>)
}

function toggleConnectorDashed(dashed: boolean) {
  updateSelectedStyle({ dashed } as Record<string, unknown>)
}

function togglePointerAtBeginning() {
  updateSelectedStyle({ startArrowhead: !currentPointerAtBeginning.value } as Record<string, unknown>)
}

function togglePointerAtEnding() {
  updateSelectedStyle({ endArrowhead: !currentPointerAtEnding.value } as Record<string, unknown>)
}
</script>

<template>
  <aside
    v-if="isVisible"
    id="compact-property-panel"
    ref="panelRef"
    aria-label="Compact Properties Panel"
    :data-placement="floatingLayout ? floatingLayout.side : 'docked'"
    class="pointer-events-auto fixed z-30 flex -translate-x-1/2 flex-col items-center"
    :class="floatingLayout ? '' : 'bottom-19 left-1/2 md:bottom-5'"
    :style="
      floatingLayout
        ? {
            left: `${floatingLayout.left}px`,
            top: `${floatingLayout.top}px`
          }
        : undefined
    "
  >
    <!-- Contextual Flyout Popover Card (opens away from the selected object or within viewport bounds) -->
    <div
      v-if="openSection"
      id="compact-property-popover"
      class="absolute left-1/2 z-40 w-64 max-w-[calc(100vw-1rem)] rounded-2xl border border-slate-200/90 bg-white/98 p-2.5 shadow-2xl backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/98"
      :class="floatingLayout?.popoverDown ? 'top-full mt-1.5' : 'bottom-full mb-1.5'"
      :style="{
        transform: `translateX(calc(-50% + ${floatingLayout?.popoverShiftX ?? 0}px))`
      }"
    >
      <!-- Stroke / Text Color Popover -->
      <div v-if="openSection === 'stroke'" class="flex flex-col gap-1.5">
        <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {{ hasTextSelected && !showFillSection ? 'Text Color' : 'Stroke Color' }}
        </span>
        <div class="grid grid-cols-9 gap-1.5">
          <button
            v-for="color in strokePalette"
            :key="color"
            type="button"
            class="relative size-6 overflow-hidden rounded-full border transition-transform hover:scale-110"
            :class="[
              currentStroke === color
                ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900'
                : 'border-slate-300 dark:border-slate-700'
            ]"
            :style="
              color === 'transparent'
                ? {
                    backgroundImage:
                      'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
                    backgroundSize: '8px 8px',
                    backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px',
                    backgroundColor: '#ffffff'
                  }
                : { backgroundColor: color }
            "
            :aria-label="`Stroke ${color}`"
            @click="setStroke(color)"
          >
            <span
              v-if="color === 'transparent'"
              class="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <span class="block h-0.5 w-6 -rotate-45 bg-rose-500" />
            </span>
          </button>
        </div>
      </div>

      <!-- Fill Color Popover -->
      <div v-else-if="openSection === 'fill'" class="flex flex-col gap-1.5">
        <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Fill Color
        </span>
        <div class="grid grid-cols-9 gap-1.5">
          <button
            v-for="color in fillPalette"
            :key="color"
            type="button"
            class="relative size-6 overflow-hidden rounded-full border transition-transform hover:scale-110"
            :class="[
              currentFill === color
                ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900'
                : 'border-slate-300 dark:border-slate-700'
            ]"
            :style="
              color === 'transparent'
                ? {
                    backgroundImage:
                      'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
                    backgroundSize: '8px 8px',
                    backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px',
                    backgroundColor: '#ffffff'
                  }
                : { backgroundColor: color }
            "
            :aria-label="`Fill ${color}`"
            @click="setFill(color)"
          >
            <span
              v-if="color === 'transparent'"
              class="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <span class="block h-0.5 w-6 -rotate-45 bg-rose-500" />
            </span>
          </button>
        </div>
      </div>

      <!-- Stroke Width & Opacity Popover -->
      <div v-else-if="openSection === 'style'" class="flex flex-col gap-2.5">
        <div v-if="showStrokeWidthSection" class="flex flex-col gap-1">
          <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Stroke Width
          </span>
          <div class="grid grid-cols-4 gap-1">
            <UButton
              v-for="w in strokeWidths"
              :key="w"
              :color="currentStrokeWidth === w ? 'primary' : 'neutral'"
              :variant="currentStrokeWidth === w ? 'subtle' : 'ghost'"
              size="xs"
              class="justify-center"
              @click="setStrokeWidth(w)"
            >
              <span
                class="block w-5 rounded-full bg-current"
                :style="{ height: `${Math.min(6, Math.max(1.5, w))}px` }"
              />
            </UButton>
          </div>
        </div>

        <div class="flex flex-col gap-1">
          <div class="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Opacity</span>
            <span>{{ currentOpacity }}%</span>
          </div>
          <input
            type="range"
            min="15"
            max="100"
            step="5"
            :value="currentOpacity"
            class="h-1.5 w-full cursor-pointer accent-indigo-600"
            @input="setOpacity(Number(($event.target as HTMLInputElement).value))"
          />
        </div>
      </div>

      <!-- Smart Connector Controls Popover -->
      <div v-else-if="openSection === 'connector'" class="flex flex-col gap-2">
        <div class="flex flex-col gap-1">
          <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Routing
          </span>
          <div class="grid grid-cols-3 gap-1">
            <UButton
              id="compact-route-orthogonal-btn"
              :color="currentConnectorRoute === 'orthogonal' ? 'primary' : 'neutral'"
              :variant="currentConnectorRoute === 'orthogonal' ? 'subtle' : 'ghost'"
              size="xs"
              class="justify-center gap-1 text-[10.5px]"
              @click="setConnectorRoute('orthogonal')"
            >
              <CornerDownRight class="size-3" />
              <span>Elbow</span>
            </UButton>
            <UButton
              id="compact-route-curved-btn"
              :color="currentConnectorRoute === 'curved' ? 'primary' : 'neutral'"
              :variant="currentConnectorRoute === 'curved' ? 'subtle' : 'ghost'"
              size="xs"
              class="justify-center gap-1 text-[10.5px]"
              @click="setConnectorRoute('curved')"
            >
              <Spline class="size-3" />
              <span>Curved</span>
            </UButton>
            <UButton
              id="compact-route-straight-btn"
              :color="currentConnectorRoute === 'straight' ? 'primary' : 'neutral'"
              :variant="currentConnectorRoute === 'straight' ? 'subtle' : 'ghost'"
              size="xs"
              class="justify-center gap-1 text-[10.5px]"
              @click="setConnectorRoute('straight')"
            >
              <MoveUpRight class="size-3" />
              <span>Direct</span>
            </UButton>
          </div>
        </div>

        <div class="flex flex-col gap-1">
          <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Pointers
          </span>
          <div class="grid grid-cols-2 gap-1">
            <UButton
              id="compact-pointer-beginning-btn"
              :color="currentPointerAtBeginning ? 'primary' : 'neutral'"
              :variant="currentPointerAtBeginning ? 'subtle' : 'ghost'"
              size="xs"
              class="justify-center gap-1 text-[10px]"
              :aria-pressed="currentPointerAtBeginning"
              title="pointerAtBeginning"
              @click="togglePointerAtBeginning"
            >
              <ArrowLeft class="size-3 shrink-0" />
              <span>pointerAtBeginning</span>
            </UButton>
            <UButton
              id="compact-pointer-ending-btn"
              :color="currentPointerAtEnding ? 'primary' : 'neutral'"
              :variant="currentPointerAtEnding ? 'subtle' : 'ghost'"
              size="xs"
              class="justify-center gap-1 text-[10px]"
              :aria-pressed="currentPointerAtEnding"
              title="pointerAtEnding"
              @click="togglePointerAtEnding"
            >
              <span>pointerAtEnding</span>
              <ArrowRight class="size-3 shrink-0" />
            </UButton>
          </div>
        </div>

        <div v-if="selectedElements.some((el) => el.type === 'smart-connector')" class="flex flex-col gap-1">
          <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Pattern
          </span>
          <div class="grid grid-cols-2 gap-1">
            <UButton
              :color="!currentConnectorDashed ? 'primary' : 'neutral'"
              :variant="!currentConnectorDashed ? 'subtle' : 'ghost'"
              size="xs"
              class="justify-center text-[10.5px]"
              @click="toggleConnectorDashed(false)"
            >
              Solid
            </UButton>
            <UButton
              :color="currentConnectorDashed ? 'primary' : 'neutral'"
              :variant="currentConnectorDashed ? 'subtle' : 'ghost'"
              size="xs"
              class="justify-center text-[10.5px]"
              @click="toggleConnectorDashed(true)"
            >
              Dashed
            </UButton>
          </div>
        </div>
      </div>

      <!-- Typography Popover -->
      <div v-else-if="openSection === 'text'" class="flex flex-col gap-2">
        <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Font Size ({{ currentFontSize }}px) &amp; Align
        </span>
        <div class="grid grid-cols-4 gap-1">
          <UButton
            v-for="sz in [14, 18, 24, 34]"
            :key="sz"
            :color="currentFontSize === sz ? 'primary' : 'neutral'"
            :variant="currentFontSize === sz ? 'subtle' : 'ghost'"
            size="xs"
            class="justify-center text-[11px]"
            @click="setFontSize(sz)"
          >
            {{ sz }}
          </UButton>
        </div>
        <div class="flex items-center gap-1">
          <UButton
            :color="currentTextAlign === 'left' ? 'primary' : 'neutral'"
            :variant="currentTextAlign === 'left' ? 'subtle' : 'ghost'"
            size="xs"
            class="flex-1 justify-center"
            @click="setTextAlign('left')"
          >
            <AlignLeft class="size-3.5" />
          </UButton>
          <UButton
            :color="currentTextAlign === 'center' ? 'primary' : 'neutral'"
            :variant="currentTextAlign === 'center' ? 'subtle' : 'ghost'"
            size="xs"
            class="flex-1 justify-center"
            @click="setTextAlign('center')"
          >
            <AlignCenter class="size-3.5" />
          </UButton>
          <UButton
            :color="currentTextAlign === 'right' ? 'primary' : 'neutral'"
            :variant="currentTextAlign === 'right' ? 'subtle' : 'ghost'"
            size="xs"
            class="flex-1 justify-center"
            @click="setTextAlign('right')"
          >
            <AlignRight class="size-3.5" />
          </UButton>
        </div>
      </div>

      <!-- Quick Caption / Card Content Popover -->
      <div v-else-if="openSection === 'content'" class="flex flex-col gap-2">
        <template v-if="singleSelectedBox">
          <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Shape Caption
          </span>
          <textarea
            rows="2"
            :value="singleSelectedBox.caption ?? ''"
            placeholder="Type shape caption..."
            class="select-text w-full resize-y rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
            @change="updateBoxCaption(($event.target as HTMLTextAreaElement).value)"
          />
        </template>
        <template v-else-if="singleSelectedCard">
          <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Card Title &amp; Body
          </span>
          <input
            type="text"
            :value="singleSelectedCard.title"
            placeholder="Card title..."
            class="select-text w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
            @change="updateCardField('title', ($event.target as HTMLInputElement).value)"
          />
          <textarea
            rows="2"
            :value="singleSelectedCard.body"
            placeholder="Card body..."
            class="select-text w-full resize-y rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
            @change="updateCardField('body', ($event.target as HTMLTextAreaElement).value)"
          />
        </template>
      </div>

      <!-- Z-Order Layers Popover -->
      <div v-else-if="openSection === 'layers'" class="flex flex-col gap-1.5">
        <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Layer Order (Z-Order)
        </span>
        <div class="grid grid-cols-4 gap-1">
          <UButton
            color="neutral"
            variant="soft"
            size="xs"
            class="justify-center"
            aria-label="Send to Back"
            @click="sendToBack"
          >
            <SendToBack class="size-3.5" />
          </UButton>
          <UButton
            color="neutral"
            variant="soft"
            size="xs"
            class="justify-center"
            aria-label="Send Backward"
            @click="sendBackward"
          >
            <ArrowDown class="size-3.5" />
          </UButton>
          <UButton
            color="neutral"
            variant="soft"
            size="xs"
            class="justify-center"
            aria-label="Bring Forward"
            @click="bringForward"
          >
            <ArrowUp class="size-3.5" />
          </UButton>
          <UButton
            color="neutral"
            variant="soft"
            size="xs"
            class="justify-center"
            aria-label="Bring to Front"
            @click="bringToFront"
          >
            <BringToFront class="size-3.5" />
          </UButton>
        </div>
      </div>
    </div>

    <!-- Ultra-Compact Single-Row Pill Bar -->
    <div
      id="compact-property-bar"
      ref="barRef"
      class="flex max-w-[calc(100vw-1rem)] items-center gap-1 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white/95 px-2 py-1 shadow-xl backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/95"
    >
      <!-- Stroke / Text Color Swatch Trigger -->
      <button
        id="compact-stroke-trigger"
        type="button"
        class="flex size-7 shrink-0 items-center justify-center rounded-xl transition hover:bg-slate-100 dark:hover:bg-slate-800"
        :class="openSection === 'stroke' ? 'bg-indigo-50 ring-1 ring-indigo-500 dark:bg-indigo-950/60' : ''"
        aria-label="Stroke Color"
        title="Stroke / Text Color"
        @click="toggleSection('stroke')"
      >
        <span
          class="relative block size-4.5 overflow-hidden rounded-full border-2 border-slate-300 dark:border-slate-600"
          :style="
            currentStroke === 'transparent'
              ? {
                  backgroundImage:
                    'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
                  backgroundSize: '6px 6px',
                  backgroundColor: '#ffffff'
                }
              : { backgroundColor: currentStroke }
          "
        >
          <span
            v-if="currentStroke === 'transparent'"
            class="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <span class="block h-0.5 w-5 -rotate-45 bg-rose-500" />
          </span>
        </span>
      </button>

      <!-- Fill Color Swatch Trigger -->
      <button
        v-if="showFillSection"
        id="compact-fill-trigger"
        type="button"
        class="flex size-7 shrink-0 items-center justify-center rounded-xl transition hover:bg-slate-100 dark:hover:bg-slate-800"
        :class="openSection === 'fill' ? 'bg-indigo-50 ring-1 ring-indigo-500 dark:bg-indigo-950/60' : ''"
        aria-label="Fill Color"
        title="Fill Color"
        @click="toggleSection('fill')"
      >
        <span class="relative flex size-4.5 items-center justify-center">
          <PaintBucket class="size-3.5 text-slate-600 dark:text-slate-300" />
          <span
            class="absolute right-0 bottom-0 size-2 rounded-full border border-slate-400"
            :style="
              currentFill === 'transparent'
                ? { backgroundColor: '#ffffff' }
                : { backgroundColor: currentFill }
            "
          />
        </span>
      </button>

      <!-- Stroke Width & Opacity Trigger -->
      <button
        id="compact-style-trigger"
        type="button"
        class="flex h-7 shrink-0 items-center gap-1 rounded-xl px-1.5 text-[10.5px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        :class="openSection === 'style' ? 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300' : ''"
        aria-label="Stroke Width and Opacity"
        title="Stroke Width & Opacity"
        @click="toggleSection('style')"
      >
        <SlidersHorizontal class="size-3.5" />
        <span>{{ currentOpacity }}%</span>
      </button>

      <!-- Smart Connector Options Trigger -->
      <button
        v-if="hasSmartConnector"
        id="compact-connector-trigger"
        type="button"
        class="flex size-7 shrink-0 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        :class="openSection === 'connector' ? 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300' : ''"
        aria-label="Connector Routing and Pointers"
        title="Connector Routing & Pointers"
        @click="toggleSection('connector')"
      >
        <Workflow class="size-3.5" />
      </button>

      <!-- Typography Trigger -->
      <button
        v-if="hasTextSelected"
        id="compact-text-trigger"
        type="button"
        class="flex h-7 shrink-0 items-center gap-0.5 rounded-xl px-1.5 text-[10.5px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        :class="openSection === 'text' ? 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300' : ''"
        aria-label="Typography"
        title="Font Size & Alignment"
        @click="toggleSection('text')"
      >
        <Type class="size-3.5" />
        <span>{{ currentFontSize }}</span>
      </button>

      <!-- Caption / Card Text Quick-Edit Trigger -->
      <button
        v-if="hasEditableContent"
        id="compact-content-trigger"
        type="button"
        class="flex size-7 shrink-0 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        :class="openSection === 'content' ? 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300' : ''"
        aria-label="Edit Text Content"
        title="Edit Caption / Card Text"
        @click="toggleSection('content')"
      >
        <FileText class="size-3.5" />
      </button>

      <!-- Selection Actions: Z-Order, Duplicate, Delete -->
      <template v-if="selectedElements.length > 0">
        <div class="mx-0.5 h-4 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />

        <button
          id="compact-layers-trigger"
          type="button"
          class="flex size-7 shrink-0 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          :class="openSection === 'layers' ? 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300' : ''"
          aria-label="Layer Order"
          title="Layer Order (Z-Order)"
          @click="toggleSection('layers')"
        >
          <Layers class="size-3.5" />
        </button>

        <button
          id="compact-duplicate-btn"
          type="button"
          class="flex size-7 shrink-0 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 active:scale-95 dark:text-slate-200 dark:hover:bg-slate-800"
          aria-label="Duplicate"
          title="Duplicate"
          @click="duplicateSelected"
        >
          <Copy class="size-3.5" />
        </button>

        <button
          id="compact-delete-btn"
          type="button"
          class="flex size-7 shrink-0 items-center justify-center rounded-xl text-rose-600 transition hover:bg-rose-50 active:scale-95 dark:text-rose-400 dark:hover:bg-rose-950/50"
          aria-label="Delete"
          title="Delete"
          @click="deleteSelected"
        >
          <Trash2 class="size-3.5" />
        </button>
      </template>
    </div>
  </aside>
</template>
