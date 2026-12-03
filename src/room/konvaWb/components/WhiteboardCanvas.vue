<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import Konva from 'konva'
import { useColorMode } from '@vueuse/core'
import { useWhiteboard } from '../composables/useWhiteboard'
import type {
  WhiteboardElement,
  BoxElement,
  CardElement,
  LineElement,
  TextElement,
  StrokeElement,
  SmartConnectorElement,
  ConnectorAnchorSide
} from '../types/whiteboard'
import { generateId, deepClone } from '../utils/identity'
import {
  getElementBounds,
  boxesIntersect,
  hitTestElementAtPoint,
  getShapeCenter,
  getCombinedBounds,
  isConnectableElement,
  getShapeAnchorPorts,
  getAnchorPortForSide,
  detectSnapTargetPort,
  computeSmartConnectorGeometry
} from '../utils/geometry'
import {useWbStore} from "@/room/konvaWb/wbStore.ts";

const wbStore = useWbStore();


// Enable multi-touch drag support in Konva
Konva.hitOnDragEnabled = true

const props = defineProps<{
  showGrid: boolean
}>()

const emit = defineEmits<{
  (e: 'canvas-ready'): void
}>()

const {
  currentUser,
  elementsMap,
  sortedElements,
  selectedIds,
  activeTool,
  isReadOnly,
  viewport,
  activePeers,
  defaultStroke,
  defaultFill,
  defaultStrokeWidth,
  defaultOpacity,
  defaultFontSize,
  defaultConnectorRoute,
  defaultConnectorOpacity,
  defaultConnectorStartArrow,
  defaultConnectorEndArrow,
  getNextZIndex,
  setTool,
  setViewportDimensions,
  setSelection,
  toggleSelection,
  commitLocalTransaction,
  previewElementsLive,
  finalizeGestureHistory,
  snapshotElementsMap,
  updateCursor
} = useWhiteboard()

const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

const containerRef = ref<HTMLDivElement | null>(null)
const stageRef = ref<{ getNode: () => Konva.Stage } | null>(null)
const contentLayerRef = ref<{ getNode: () => Konva.Layer } | null>(null)
const transformerRef = ref<{ getNode: () => Konva.Transformer } | null>(null)
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const captionTextareaRef = ref<HTMLTextAreaElement | null>(null)
const cardEditorRef = ref<HTMLDivElement | null>(null)
const cardTitleInputRef = ref<HTMLInputElement | null>(null)
const cardBodyTextareaRef = ref<HTMLTextAreaElement | null>(null)

// const stageWidth = ref(window.innerWidth)
// const stageHeight = ref(window.innerHeight)
const stageWidth = computed(() => wbStore.boardWidth)// ref(wbStore.boardWidth)
const stageHeight = computed(() => wbStore.boardHeight) //ref(wbStore.boardHeight)
// Spacebar temporary pan mode
const isSpacePressed = ref(false)
const isPanning = ref(false)
const panLastPos = ref<{ x: number; y: number } | null>(null)

// Pinch-to-zoom state for touch screens
const isPinching = ref(false)
let lastPinchDist = 0
let lastPinchCenter: { x: number; y: number } | null = null

// Marquee selection box in world coordinates
const marquee = ref<{
  active: boolean
  startX: number
  startY: number
  x: number
  y: number
  width: number
  height: number
  additive: boolean
  initialSelection: string[]
}>({
  active: false,
  startX: 0,
  startY: 0,
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  additive: false,
  initialSelection: []
})

// Active creation / eraser / smart-connector endpoint re-drag state
let gestureBeforeSnapshot: Map<string, WhiteboardElement> | null = null
const activeDraftId = ref<string | null>(null)
const draftOrigin = ref<{ x: number; y: number }>({ x: 0, y: 0 })
const hoveredBindTargetId = ref<string | null>(null)
const hoveredAnchorSide = ref<ConnectorAnchorSide | null>(null)
const draggingConnectorEndpoint = ref<{
  connectorId: string
  end: 'start' | 'end'
} | null>(null)
const isErasing = ref(false)
const eraserTrail = ref<number[]>([])
const erasedIdsInGesture = new Set<string>()

const singleSelectedConnector = computed<SmartConnectorElement | null>(() => {
  if (isReadOnly.value || selectedIds.value.length !== 1) return null
  const el = elementsMap.value.get(selectedIds.value[0])
  return el && el.type === 'smart-connector' ? el : null
})

const showConnectorAnchorPorts = computed(() => {
  return (
    !isReadOnly.value &&
    (activeTool.value === 'smart-connector' || draggingConnectorEndpoint.value !== null)
  )
})

const connectableShapes = computed(() => {
  return sortedElements.value.filter((el) => isConnectableElement(el))
})

// Inline text editor state
const editingTextId = ref<string | null>(null)
const editingTextValue = ref('')
const editingTextStyle = ref<Record<string, string>>({})
const pendingTextPlacement = ref<{ x: number; y: number } | null>(null)
let editorOpenedAt = 0

// Inline Shape Caption editor state (for rectangle, ellipse, diamond, triangle)
const editingCaptionId = ref<string | null>(null)
const editingCaptionValue = ref('')
const editingCaptionStyle = ref<Record<string, string>>({})
let captionEditorOpenedAt = 0
let captionInitialValue = ''

// Inline Card (Title + Body) editor state
const editingCardId = ref<string | null>(null)
const editingCardTitle = ref('')
const editingCardBody = ref('')
const editingCardStyle = ref<Record<string, string>>({})
let cardEditorOpenedAt = 0
let cardInitialSnapshot: { title: string; body: string; height: number } | null = null
let isNewCardDraft = false

// Compute adaptive CSS dot grid styling synchronized with pan & zoom
const dotGridStyle = computed(() => {
  if (!props.showGrid) return {}
  let baseSpacing = 24
  const scale = viewport.value.scale
  while (baseSpacing * scale < 14) baseSpacing *= 2
  while (baseSpacing * scale > 64) baseSpacing /= 2

  const scaledGap = baseSpacing * scale
  const dotRadius = Math.max(1, Math.min(2.2, 1.3 * Math.sqrt(scale)))
  const dotColor = isDark.value ? 'rgba(148, 163, 184, 0.24)' : 'rgba(100, 116, 139, 0.28)'
  const offsetX = ((viewport.value.x % scaledGap) + scaledGap) % scaledGap
  const offsetY = ((viewport.value.y % scaledGap) + scaledGap) % scaledGap

  return {
    backgroundImage: `radial-gradient(circle, ${dotColor} ${dotRadius}px, transparent ${dotRadius + 0.5}px)`,
    backgroundSize: `${scaledGap}px ${scaledGap}px`,
    backgroundPosition: `${offsetX}px ${offsetY}px`
  }
})

const canvasCursorClass = computed(() => {
  if (isPanning.value) return 'cursor-grabbing'
  if (isReadOnly.value || isSpacePressed.value || activeTool.value === 'hand') return 'cursor-grab'
  if (activeTool.value === 'text') return 'cursor-text'
  if (activeTool.value === 'eraser') return 'cursor-cell'
  if (activeTool.value !== 'select') return 'cursor-crosshair'
  return 'cursor-default'
})

// Convert screen coordinates (relative to stage container) to world coordinates
function screenToWorld(sx: number, sy: number) {
  return {
    x: (sx - viewport.value.x) / viewport.value.scale,
    y: (sy - viewport.value.y) / viewport.value.scale
  }
}

function getStagePointerWorld(): { x: number; y: number } | null {
  const stage = stageRef.value?.getNode()
  if (!stage) return null
  const pos = stage.getPointerPosition()
  if (!pos) return null
  return screenToWorld(pos.x, pos.y)
}

// Sync Konva Transformer nodes whenever selection or elements change
function syncTransformerNodes() {
  const tr = transformerRef.value?.getNode()
  const layer = contentLayerRef.value?.getNode()
  if (!tr || !layer) return

  if (
    isReadOnly.value ||
    activeTool.value !== 'select' ||
    editingTextId.value ||
    editingCaptionId.value ||
    editingCardId.value
  ) {
    tr.nodes([])
    layer.batchDraw()
    return
  }

  const nodes: Konva.Node[] = []
  for (const id of selectedIds.value) {
    const el = elementsMap.value.get(id)
    // Exclude bound smart-connectors (or single selected smart-connector) from Transformer
    // so bound connectors reroute cleanly via endpoint ports instead of raw scaling/detaching!
    if (el?.type === 'smart-connector') {
      if (selectedIds.value.length === 1 || el.startBindingId || el.endBindingId) {
        continue
      }
    }
    const node = layer.findOne(`#${id}`)
    if (node) nodes.push(node)
  }
  tr.nodes(nodes)
  layer.batchDraw()
}

watch(
  [
    selectedIds,
    () => sortedElements.value.length,
    activeTool,
    editingTextId,
    editingCaptionId,
    editingCardId,
    isReadOnly
  ],
  async () => {
    if (isReadOnly.value && editingTextId.value) {
      commitInlineTextEdit()
    }
    if (isReadOnly.value && editingCaptionId.value) {
      commitInlineCaptionEdit()
    }
    if (isReadOnly.value && editingCardId.value) {
      commitInlineCardEdit()
    }
    await nextTick()
    syncTransformerNodes()
  },
  { deep: true }
)

// Wheel zoom / trackpad pan
function handleWheel(e: Konva.KonvaEventObject<WheelEvent>) {
  e.evt.preventDefault()
  const stage = stageRef.value?.getNode()
  if (!stage) return

  const pointer = stage.getPointerPosition()
  if (!pointer) return

  // Pinch-zoom on trackpad sets ctrlKey = true; normal mouse wheel zooms too unless shiftKey
  if (e.evt.ctrlKey || e.evt.metaKey || (!e.evt.shiftKey && Math.abs(e.evt.deltaX) === 0)) {
    const oldScale = viewport.value.scale
    const zoomFactor = Math.exp(-e.evt.deltaY * 0.0018)
    const newScale = Math.min(5, Math.max(0.1, oldScale * zoomFactor))

    const mousePointTo = {
      x: (pointer.x - viewport.value.x) / oldScale,
      y: (pointer.y - viewport.value.y) / oldScale
    }

    viewport.value = {
      scale: newScale,
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale
    }
  } else {
    // Two-finger trackpad scroll pans the infinite canvas
    viewport.value = {
      ...viewport.value,
      x: viewport.value.x - e.evt.deltaX,
      y: viewport.value.y - e.evt.deltaY
    }
  }
}

// Touch screen pinch-to-zoom & two-finger pan handlers
function getTouchDistance(t1: Touch, t2: Touch) {
  return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)
}

function getTouchCenter(t1: Touch, t2: Touch, rect: DOMRect) {
  return {
    x: (t1.clientX + t2.clientX) / 2 - rect.left,
    y: (t1.clientY + t2.clientY) / 2 - rect.top
  }
}

function handleTouchStart(e: Konva.KonvaEventObject<TouchEvent>) {
  const touches = e.evt.touches
  if (touches.length >= 2) {
    e.evt.preventDefault()
    isPinching.value = true
    // Cancel any single-finger draft started milliseconds earlier
    if (activeDraftId.value && gestureBeforeSnapshot) {
      elementsMap.value = gestureBeforeSnapshot
      activeDraftId.value = null
      gestureBeforeSnapshot = null
    }
    marquee.value.active = false
    isErasing.value = false

    const rect = containerRef.value?.getBoundingClientRect()
    if (!rect) return
    lastPinchDist = getTouchDistance(touches[0], touches[1])
    lastPinchCenter = getTouchCenter(touches[0], touches[1], rect)
    return
  }

  handlePointerDown(e)
}

function handleTouchMove(e: Konva.KonvaEventObject<TouchEvent>) {
  const touches = e.evt.touches
  if (touches.length >= 2 || isPinching.value) {
    if (touches.length < 2) return
    e.evt.preventDefault()
    const rect = containerRef.value?.getBoundingClientRect()
    if (!rect) return

    const newDist = getTouchDistance(touches[0], touches[1])
    const newCenter = getTouchCenter(touches[0], touches[1], rect)

    if (!lastPinchCenter || lastPinchDist === 0) {
      lastPinchDist = newDist
      lastPinchCenter = newCenter
      return
    }

    const oldScale = viewport.value.scale
    const pointTo = {
      x: (lastPinchCenter.x - viewport.value.x) / oldScale,
      y: (lastPinchCenter.y - viewport.value.y) / oldScale
    }

    const scaleRatio = newDist / lastPinchDist
    const newScale = Math.min(5, Math.max(0.1, oldScale * scaleRatio))

    viewport.value = {
      scale: newScale,
      x: newCenter.x - pointTo.x * newScale,
      y: newCenter.y - pointTo.y * newScale
    }

    lastPinchDist = newDist
    lastPinchCenter = newCenter
    return
  }

  handlePointerMove(e)
}

function handleTouchEnd(e: Konva.KonvaEventObject<TouchEvent>) {
  if (isPinching.value) {
    if (e.evt.touches.length < 2) {
      isPinching.value = false
      lastPinchDist = 0
      lastPinchCenter = null
    }
    return
  }
  handlePointerUp()
}

// Unified pointer down (mouse + 1-finger touch)
function handlePointerDown(e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) {
  if (editingTextId.value) {
    commitInlineTextEdit()
    return
  }
  if (editingCaptionId.value) {
    commitInlineCaptionEdit()
    return
  }
  if (editingCardId.value) {
    commitInlineCardEdit()
    return
  }

  const stage = stageRef.value?.getNode()
  if (!stage) return
  const pos = stage.getPointerPosition()
  if (!pos) return

  const isMiddleClick = 'button' in e.evt && e.evt.button === 1
  const isRightClick = 'button' in e.evt && e.evt.button === 2
  if (isRightClick) return

  // Panning mode (Read-Only View mode, Hand tool, middle mouse button, or Spacebar held)
  if (isReadOnly.value || isMiddleClick || isSpacePressed.value || activeTool.value === 'hand') {
    isPanning.value = true
    panLastPos.value = { x: pos.x, y: pos.y }
    const world = screenToWorld(pos.x, pos.y)
    updateCursor(world.x, world.y)
    return
  }

  const world = screenToWorld(pos.x, pos.y)
  updateCursor(world.x, world.y)

  const tool = activeTool.value

  // SELECT TOOL
  if (tool === 'select') {
    const clickedOnEmpty = e.target === stage
    if (clickedOnEmpty) {
      const shiftHeld = 'shiftKey' in e.evt && Boolean(e.evt.shiftKey)
      if (!shiftHeld) {
        setSelection([])
      }
      marquee.value = {
        active: true,
        startX: world.x,
        startY: world.y,
        x: world.x,
        y: world.y,
        width: 0,
        height: 0,
        additive: shiftHeld,
        initialSelection: [...selectedIds.value]
      }
    }
    return
  }

  // ERASER TOOL
  if (tool === 'eraser') {
    gestureBeforeSnapshot = snapshotElementsMap()
    isErasing.value = true
    erasedIdsInGesture.clear()
    eraserTrail.value = [world.x, world.y]
    eraseAtPoint(world.x, world.y)
    return
  }

  // TEXT TOOL — defer creation & focus to pointerup/click so browser mouseup on canvas doesn't immediately blur the textarea!
  if (tool === 'text') {
    pendingTextPlacement.value = { x: world.x, y: world.y }
    return
  }

  // SHAPE / PEN / BRUSH / ARROW CREATION
  gestureBeforeSnapshot = snapshotElementsMap()
  const id = generateId('el')
  activeDraftId.value = id
  draftOrigin.value = { x: world.x, y: world.y }
  const now = Date.now()
  const zIndex = getNextZIndex()

  if (tool === 'card') {
    const cardFill = defaultFill.value === 'transparent' ? '#ffffff' : defaultFill.value
    const cardEl: CardElement = {
      id,
      type: 'card',
      x: world.x,
      y: world.y,
      width: 4,
      height: 4,
      cornerRadius: 14,
      title: 'Card Title',
      body: '',
      fontSize: 14,
      fontFamily: 'Inter, system-ui, sans-serif',
      align: 'left',
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      stroke: defaultStroke.value,
      strokeWidth: defaultStrokeWidth.value,
      fill: cardFill,
      opacity: defaultOpacity.value,
      zIndex,
      updatedAt: now,
      createdBy: currentUser.value.id,
      updatedBy: currentUser.value.id
    }
    previewElementsLive([cardEl])
    return
  }

  if (
    tool === 'rectangle' ||
    tool === 'ellipse' ||
    tool === 'diamond' ||
    tool === 'triangle'
  ) {
    const box: BoxElement = {
      id,
      type: tool,
      x: world.x,
      y: world.y,
      width: 2,
      height: 2,
      cornerRadius: tool === 'rectangle' ? 10 : 0,
      caption: '',
      fontSize: 16,
      fontFamily: 'Inter, system-ui, sans-serif',
      align: 'center',
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      stroke: defaultStroke.value,
      strokeWidth: defaultStrokeWidth.value,
      fill: defaultFill.value,
      opacity: defaultOpacity.value,
      zIndex,
      updatedAt: now,
      createdBy: currentUser.value.id,
      updatedBy: currentUser.value.id
    }
    previewElementsLive([box])
    return
  }

  if (tool === 'line') {
    const lineStroke =
      defaultStroke.value === 'transparent'
        ? isDark.value
          ? '#f8fafc'
          : '#0f172a'
        : defaultStroke.value
    const lineEl: LineElement = {
      id,
      type: 'line',
      x: world.x,
      y: world.y,
      points: [0, 0, 1, 1],
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      stroke: lineStroke,
      strokeWidth: Math.max(2, defaultStrokeWidth.value),
      fill: 'transparent',
      opacity: defaultOpacity.value,
      zIndex,
      updatedAt: now,
      createdBy: currentUser.value.id,
      updatedBy: currentUser.value.id
    }
    previewElementsLive([lineEl])
    return
  }

  if (tool === 'pen' || tool === 'brush') {
    const isBrush = tool === 'brush'
    const strokeEl: StrokeElement = {
      id,
      type: tool,
      x: world.x,
      y: world.y,
      points: [0, 0, 0.5, 0.5],
      tension: 0.45,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      stroke: defaultStroke.value,
      strokeWidth: isBrush ? Math.max(14, defaultStrokeWidth.value * 5) : defaultStrokeWidth.value,
      fill: 'transparent',
      opacity: isBrush ? Math.min(0.45, defaultOpacity.value) : defaultOpacity.value,
      zIndex,
      updatedAt: now,
      createdBy: currentUser.value.id,
      updatedBy: currentUser.value.id
    }
    previewElementsLive([strokeEl])
    return
  }

  if (tool === 'smart-connector') {
    const snapRadius = 20 / viewport.value.scale
    const startSnap = detectSnapTargetPort(sortedElements.value, world.x, world.y, snapRadius)
    const startPt = startSnap ? { x: startSnap.port.x, y: startSnap.port.y } : { x: world.x, y: world.y }
    draftOrigin.value = startPt
    const connStroke =
      defaultStroke.value === 'transparent' ? '#6366f1' : defaultStroke.value

    const connEl: SmartConnectorElement = {
      id,
      type: 'smart-connector',
      x: startPt.x,
      y: startPt.y,
      points: [0, 0, 1, 1],
      startBindingId: startSnap ? startSnap.element.id : null,
      endBindingId: null,
      startAnchor: startSnap ? startSnap.anchor : null,
      endAnchor: null,
      routeType: defaultConnectorRoute.value,
      pointerLength: 12,
      pointerWidth: 12,
      startArrowhead: defaultConnectorStartArrow.value,
      endArrowhead: defaultConnectorEndArrow.value,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      stroke: connStroke,
      strokeWidth: Math.max(2, defaultStrokeWidth.value),
      fill: connStroke,
      opacity: defaultConnectorOpacity.value,
      zIndex,
      updatedAt: now,
      createdBy: currentUser.value.id,
      updatedBy: currentUser.value.id
    }
    previewElementsLive([connEl])
  }
}

function eraseAtPoint(wx: number, wy: number) {
  const radius = 12 / viewport.value.scale
  const toDelete: string[] = []
  for (const el of sortedElements.value) {
    if (erasedIdsInGesture.has(el.id)) continue
    if (hitTestElementAtPoint(el, wx, wy, radius)) {
      erasedIdsInGesture.add(el.id)
      toDelete.push(el.id)
    }
  }
  if (toDelete.length > 0) {
    previewElementsLive([], toDelete)
  }
}

function handlePointerMove(e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) {
  const stage = stageRef.value?.getNode()
  if (!stage) return
  const pos = stage.getPointerPosition()
  if (!pos) return

  if (isPanning.value && panLastPos.value) {
    const dx = pos.x - panLastPos.value.x
    const dy = pos.y - panLastPos.value.y
    viewport.value = {
      ...viewport.value,
      x: viewport.value.x + dx,
      y: viewport.value.y + dy
    }
    panLastPos.value = { x: pos.x, y: pos.y }
    const world = screenToWorld(pos.x, pos.y)
    updateCursor(world.x, world.y)
    return
  }

  const world = screenToWorld(pos.x, pos.y)
  updateCursor(world.x, world.y)

  // Highlight potential smart-connector target & specific port dot
  if (activeTool.value === 'smart-connector' || draggingConnectorEndpoint.value) {
    const excludeShapeId =
      draggingConnectorEndpoint.value
        ? undefined
        : activeDraftId.value
          ? elementsMap.value.get(activeDraftId.value)?.type === 'smart-connector'
            ? (elementsMap.value.get(activeDraftId.value) as SmartConnectorElement).startBindingId ?? undefined
            : undefined
          : undefined
    const snap = detectSnapTargetPort(
      sortedElements.value,
      world.x,
      world.y,
      20 / viewport.value.scale,
      excludeShapeId
    )
    hoveredBindTargetId.value = snap ? snap.element.id : null
    hoveredAnchorSide.value = snap ? snap.port.side : null
  } else if (hoveredBindTargetId.value || hoveredAnchorSide.value) {
    hoveredBindTargetId.value = null
    hoveredAnchorSide.value = null
  }

  // Handle dragging start/end handle of an existing selected Smart Connector
  if (draggingConnectorEndpoint.value) {
    const { connectorId, end } = draggingConnectorEndpoint.value
    const conn = elementsMap.value.get(connectorId)
    if (conn && conn.type === 'smart-connector') {
      const otherBoundId = end === 'start' ? conn.endBindingId : conn.startBindingId
      const snap = detectSnapTargetPort(
        sortedElements.value,
        world.x,
        world.y,
        20 / viewport.value.scale,
        otherBoundId ?? undefined
      )

      let startPt = {
        x: conn.x + (conn.points[0] || 0),
        y: conn.y + (conn.points[1] || 0)
      }
      let endPt = {
        x: conn.x + (conn.points[conn.points.length - 2] || 0),
        y: conn.y + (conn.points[conn.points.length - 1] || 0)
      }

      const patched: SmartConnectorElement = { ...deepClone(conn) }

      if (end === 'start') {
        if (snap) {
          patched.startBindingId = snap.element.id
          patched.startAnchor = snap.anchor
          startPt = { x: snap.port.x, y: snap.port.y }
        } else {
          patched.startBindingId = null
          patched.startAnchor = null
          startPt = { x: world.x, y: world.y }
        }
      } else {
        if (snap) {
          patched.endBindingId = snap.element.id
          patched.endAnchor = snap.anchor
          endPt = { x: snap.port.x, y: snap.port.y }
        } else {
          patched.endBindingId = null
          patched.endAnchor = null
          endPt = { x: world.x, y: world.y }
        }
      }

      const startShape = patched.startBindingId
        ? elementsMap.value.get(patched.startBindingId)
        : undefined
      const endShape = patched.endBindingId
        ? elementsMap.value.get(patched.endBindingId)
        : undefined

      let startNormal: { nx: number; ny: number } | null = null
      let endNormal: { nx: number; ny: number } | null = null

      if (startShape && endShape) {
        const c2 = getShapeCenter(endShape)
        const pStart = getAnchorPortForSide(startShape, patched.startAnchor ?? 'auto', c2.x, c2.y)
        const pEnd = getAnchorPortForSide(endShape, patched.endAnchor ?? 'auto', pStart.x, pStart.y)
        const pStartRefined =
          !patched.startAnchor || patched.startAnchor === 'auto'
            ? getAnchorPortForSide(startShape, 'auto', pEnd.x, pEnd.y)
            : pStart
        startPt = { x: pStartRefined.x, y: pStartRefined.y }
        startNormal = { nx: pStartRefined.nx, ny: pStartRefined.ny }
        endPt = { x: pEnd.x, y: pEnd.y }
        endNormal = { nx: pEnd.nx, ny: pEnd.ny }
      } else if (startShape) {
        const pStart = getAnchorPortForSide(startShape, patched.startAnchor ?? 'auto', endPt.x, endPt.y)
        startPt = { x: pStart.x, y: pStart.y }
        startNormal = { nx: pStart.nx, ny: pStart.ny }
      } else if (endShape) {
        const pEnd = getAnchorPortForSide(endShape, patched.endAnchor ?? 'auto', startPt.x, startPt.y)
        endPt = { x: pEnd.x, y: pEnd.y }
        endNormal = { nx: pEnd.nx, ny: pEnd.ny }
      }

      const routed = computeSmartConnectorGeometry({
        startPt,
        endPt,
        startNormal,
        endNormal,
        startBounds: startShape ? getElementBounds(startShape) : null,
        endBounds: endShape ? getElementBounds(endShape) : null,
        routeType: patched.routeType || 'orthogonal'
      })

      patched.x = routed.x
      patched.y = routed.y
      patched.points = routed.points
      patched.rotation = 0
      patched.scaleX = 1
      patched.scaleY = 1
      patched.updatedAt = Date.now()
      patched.updatedBy = currentUser.value.id

      previewElementsLive([patched])
    }
    return
  }

  // Marquee multi-select update
  if (marquee.value.active) {
    const mx = Math.min(marquee.value.startX, world.x)
    const my = Math.min(marquee.value.startY, world.y)
    const mw = Math.abs(world.x - marquee.value.startX)
    const mh = Math.abs(world.y - marquee.value.startY)
    marquee.value.x = mx
    marquee.value.y = my
    marquee.value.width = mw
    marquee.value.height = mh

    const box = { x: mx, y: my, width: mw, height: mh }
    const hits = sortedElements.value
      .filter((el) => boxesIntersect(box, getElementBounds(el)))
      .map((el) => el.id)

    if (marquee.value.additive) {
      setSelection([...marquee.value.initialSelection, ...hits])
    } else {
      setSelection(hits)
    }
    return
  }

  // Eraser drag
  if (isErasing.value) {
    const trail = [...eraserTrail.value, world.x, world.y]
    if (trail.length > 24) {
      trail.splice(0, trail.length - 24)
    }
    eraserTrail.value = trail
    eraseAtPoint(world.x, world.y)
    return
  }

  // Active shape / stroke / arrow creation drag
  if (!activeDraftId.value) return
  const current = elementsMap.value.get(activeDraftId.value)
  if (!current) return

  const shiftHeld = 'shiftKey' in e.evt && Boolean(e.evt.shiftKey)

  if (current.type === 'card') {
    let dx = world.x - draftOrigin.value.x
    let dy = world.y - draftOrigin.value.y
    if (shiftHeld) {
      const side = Math.max(Math.abs(dx), Math.abs(dy))
      dx = dx < 0 ? -side : side
      dy = dy < 0 ? -side : side
    }
    const nx = dx < 0 ? draftOrigin.value.x + dx : draftOrigin.value.x
    const ny = dy < 0 ? draftOrigin.value.y + dy : draftOrigin.value.y
    const updated: CardElement = {
      ...deepClone(current),
      x: nx,
      y: ny,
      width: Math.max(4, Math.abs(dx)),
      height: Math.max(4, Math.abs(dy)),
      updatedAt: Date.now()
    }
    previewElementsLive([updated])
    return
  }

  if (
    current.type === 'rectangle' ||
    current.type === 'ellipse' ||
    current.type === 'diamond' ||
    current.type === 'triangle'
  ) {
    let dx = world.x - draftOrigin.value.x
    let dy = world.y - draftOrigin.value.y
    if (shiftHeld) {
      const side = Math.max(Math.abs(dx), Math.abs(dy))
      dx = dx < 0 ? -side : side
      dy = dy < 0 ? -side : side
    }
    const nx = dx < 0 ? draftOrigin.value.x + dx : draftOrigin.value.x
    const ny = dy < 0 ? draftOrigin.value.y + dy : draftOrigin.value.y
    const updated: BoxElement = {
      ...deepClone(current),
      x: nx,
      y: ny,
      width: Math.max(4, Math.abs(dx)),
      height: Math.max(4, Math.abs(dy)),
      updatedAt: Date.now()
    }
    previewElementsLive([updated])
    return
  }

  if (current.type === 'line') {
    const p1 = { x: draftOrigin.value.x, y: draftOrigin.value.y }
    let p2 = { x: world.x, y: world.y }
    if (shiftHeld) {
      const dx = world.x - p1.x
      const dy = world.y - p1.y
      const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4)
      const dist = Math.hypot(dx, dy)
      p2 = {
        x: p1.x + Math.cos(angle) * dist,
        y: p1.y + Math.sin(angle) * dist
      }
    }
    const updated: LineElement = {
      ...deepClone(current),
      x: p1.x,
      y: p1.y,
      points: [0, 0, p2.x - p1.x, p2.y - p1.y],
      updatedAt: Date.now()
    }
    previewElementsLive([updated])
    return
  }

  if (current.type === 'pen' || current.type === 'brush') {
    const relX = world.x - current.x
    const relY = world.y - current.y
    const pts = current.points
    const lastX = pts[pts.length - 2]
    const lastY = pts[pts.length - 1]
    if (Math.hypot(relX - lastX, relY - lastY) < 2 / viewport.value.scale) return
    const updated: StrokeElement = {
      ...deepClone(current),
      points: [...pts, relX, relY],
      updatedAt: Date.now()
    }
    previewElementsLive([updated])
    return
  }

  if (current.type === 'smart-connector') {
    const startShape = current.startBindingId
      ? elementsMap.value.get(current.startBindingId)
      : undefined
    const endSnap = detectSnapTargetPort(
      sortedElements.value,
      world.x,
      world.y,
      20 / viewport.value.scale,
      current.startBindingId ?? undefined
    )
    const endTarget = endSnap?.element

    let startPt = { x: draftOrigin.value.x, y: draftOrigin.value.y }
    let endPt = { x: world.x, y: world.y }
    let startNormal: { nx: number; ny: number } | null = null
    let endNormal: { nx: number; ny: number } | null = null

    if (startShape && endTarget && endSnap) {
      const pEndInitial =
        endSnap.anchor === 'auto'
          ? getAnchorPortForSide(endTarget, 'auto', startPt.x, startPt.y)
          : endSnap.port
      const pStart = getAnchorPortForSide(
        startShape,
        current.startAnchor ?? 'auto',
        pEndInitial.x,
        pEndInitial.y
      )
      const pEnd =
        endSnap.anchor === 'auto'
          ? getAnchorPortForSide(endTarget, 'auto', pStart.x, pStart.y)
          : endSnap.port
      startPt = { x: pStart.x, y: pStart.y }
      startNormal = { nx: pStart.nx, ny: pStart.ny }
      endPt = { x: pEnd.x, y: pEnd.y }
      endNormal = { nx: pEnd.nx, ny: pEnd.ny }
    } else if (startShape) {
      const pStart = getAnchorPortForSide(startShape, current.startAnchor ?? 'auto', world.x, world.y)
      startPt = { x: pStart.x, y: pStart.y }
      startNormal = { nx: pStart.nx, ny: pStart.ny }
    } else if (endTarget && endSnap) {
      const pEnd =
        endSnap.anchor === 'auto'
          ? getAnchorPortForSide(endTarget, 'auto', startPt.x, startPt.y)
          : endSnap.port
      endPt = { x: pEnd.x, y: pEnd.y }
      endNormal = { nx: pEnd.nx, ny: pEnd.ny }
    } else if (shiftHeld) {
      const dx = world.x - startPt.x
      const dy = world.y - startPt.y
      const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4)
      const dist = Math.hypot(dx, dy)
      endPt = {
        x: startPt.x + Math.cos(angle) * dist,
        y: startPt.y + Math.sin(angle) * dist
      }
    }

    const routed = computeSmartConnectorGeometry({
      startPt,
      endPt,
      startNormal,
      endNormal,
      startBounds: startShape ? getElementBounds(startShape) : null,
      endBounds: endTarget ? getElementBounds(endTarget) : null,
      routeType: shiftHeld && !startShape && !endTarget ? 'straight' : current.routeType
    })

    const updated: SmartConnectorElement = {
      ...deepClone(current),
      x: routed.x,
      y: routed.y,
      points: routed.points,
      endBindingId: endTarget ? endTarget.id : null,
      endAnchor: endSnap ? endSnap.anchor : null,
      updatedAt: Date.now()
    }
    previewElementsLive([updated])
  }
}

function handlePointerUp() {
  if (isPanning.value) {
    isPanning.value = false
    panLastPos.value = null
    return
  }

  // Create and focus new Text element on pointer release so browser mouseup does NOT steal focus
  if (pendingTextPlacement.value) {
    const place = pendingTextPlacement.value
    pendingTextPlacement.value = null

    const id = generateId('txt')
    const now = Date.now()
    const defaultTextColor =
      defaultStroke.value === '#ffffff' || defaultStroke.value === 'transparent'
        ? isDark.value
          ? '#f8fafc'
          : '#0f172a'
        : defaultStroke.value

    const newText: TextElement = {
      id,
      type: 'text',
      x: place.x,
      y: place.y - defaultFontSize.value / 2,
      width: 240,
      height: Math.max(40, defaultFontSize.value * 1.6),
      text: '',
      fontSize: defaultFontSize.value,
      fontFamily: 'Inter, system-ui, sans-serif',
      align: 'left',
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      stroke: defaultTextColor,
      strokeWidth: 0,
      fill: defaultTextColor,
      opacity: defaultOpacity.value,
      zIndex: getNextZIndex(),
      updatedAt: now,
      createdBy: currentUser.value.id,
      updatedBy: currentUser.value.id
    }

    commitLocalTransaction('Create text', (draft) => {
      draft.set(id, newText)
    })
    setTool('select')
    setSelection([id])
    openInlineTextEditor(newText, true)
    return
  }

  if (draggingConnectorEndpoint.value) {
    draggingConnectorEndpoint.value = null
    hoveredBindTargetId.value = null
    hoveredAnchorSide.value = null
    if (gestureBeforeSnapshot) {
      finalizeGestureHistory('Reconnect smart connector', gestureBeforeSnapshot)
      gestureBeforeSnapshot = null
    }
    return
  }

  if (marquee.value.active) {
    marquee.value.active = false
    return
  }

  if (isErasing.value) {
    isErasing.value = false
    eraserTrail.value = []
    if (gestureBeforeSnapshot) {
      finalizeGestureHistory('Erase elements', gestureBeforeSnapshot)
      gestureBeforeSnapshot = null
    }
    return
  }

  if (activeDraftId.value) {
    const id = activeDraftId.value
    const created = elementsMap.value.get(id)
    activeDraftId.value = null
    hoveredBindTargetId.value = null

    if (created) {
      // If user clicked without dragging a shape/card, give it a nice default size
      if (created.type === 'card') {
        const isTinyClick = created.width < 24 && created.height < 24
        const sizedCard: CardElement = {
          ...deepClone(created),
          width: isTinyClick ? 260 : Math.max(180, created.width),
          height: isTinyClick ? 165 : Math.max(115, created.height),
          x: isTinyClick ? created.x - 130 : created.x,
          y: isTinyClick ? created.y - 82 : created.y,
          title: '',
          body: '',
          updatedAt: Date.now()
        }
        previewElementsLive([sizedCard])
      } else if (
        (created.type === 'rectangle' ||
          created.type === 'ellipse' ||
          created.type === 'diamond' ||
          created.type === 'triangle') &&
        created.width < 10 &&
        created.height < 10
      ) {
        const sized: BoxElement = {
          ...deepClone(created),
          width: 160,
          height: created.type === 'triangle' ? 130 : 100,
          x: created.x - 80,
          y: created.y - (created.type === 'triangle' ? 65 : 50),
          updatedAt: Date.now()
        }
        previewElementsLive([sized])
      } else if (
        created.type === 'line' &&
        Math.hypot(created.points[2] || 0, created.points[3] || 0) < 8
      ) {
        const sizedLine: LineElement = {
          ...deepClone(created),
          points: [0, 0, 140, 0],
          updatedAt: Date.now()
        }
        previewElementsLive([sizedLine])
      } else if (
        created.type === 'smart-connector' &&
        Math.hypot(
          created.points[created.points.length - 2] || 0,
          created.points[created.points.length - 1] || 0
        ) < 8
      ) {
        const sizedConn: SmartConnectorElement = {
          ...deepClone(created),
          points: [0, 0, 70, 0, 70, 50, 150, 50],
          updatedAt: Date.now()
        }
        previewElementsLive([sizedConn])
      }
    }

    if (gestureBeforeSnapshot) {
      finalizeGestureHistory(`Create ${created?.type ?? 'element'}`, gestureBeforeSnapshot)
      gestureBeforeSnapshot = null
    }

    hoveredAnchorSide.value = null

    // Keep freehand pen/brush active for continuous sketching; switch to select for shapes & arrows
    if (created && created.type !== 'pen' && created.type !== 'brush') {
      setTool('select')
      setSelection([id])
      if (created.type === 'card') {
        const finalCard = elementsMap.value.get(id)
        if (finalCard && finalCard.type === 'card') {
          openInlineCardEditor(finalCard, 'title', true)
        }
      }
    }
  }
}

function handleMouseLeave() {
  updateCursor(null, null)
  if (isPanning.value) {
    isPanning.value = false
    panLastPos.value = null
  }
}

// Element click / tap selection
function handleElementPointerDown(
  el: WhiteboardElement,
  e: Konva.KonvaEventObject<MouseEvent | TouchEvent>
) {
  if (isReadOnly.value || isSpacePressed.value || activeTool.value === 'hand') return

  if (activeTool.value === 'eraser') {
    return
  }

  if (activeTool.value !== 'select') {
    return
  }

  e.cancelBubble = true
  const shiftHeld = 'shiftKey' in e.evt && Boolean(e.evt.shiftKey)

  if (shiftHeld) {
    toggleSelection(el.id)
  } else if (!selectedIds.value.includes(el.id)) {
    setSelection([el.id])
  }
}

// Multi-select synchronized drag tracking
let dragGroupSnapshot: Map<string, WhiteboardElement> | null = null
let dragLeaderStart: { id: string; x: number; y: number } | null = null

function handleElementDragStart(
  el: WhiteboardElement,
  e: Konva.KonvaEventObject<DragEvent>
) {
  e.cancelBubble = true
  if (!selectedIds.value.includes(el.id)) {
    setSelection([el.id])
  }
  dragGroupSnapshot = snapshotElementsMap()
  dragLeaderStart = { id: el.id, x: el.x, y: el.y }
}

function handleElementDragMove(
  el: WhiteboardElement,
  e: Konva.KonvaEventObject<DragEvent>
) {
  e.cancelBubble = true
  if (!dragGroupSnapshot || !dragLeaderStart || dragLeaderStart.id !== el.id) return
  const node = e.target
  const nx = node.x()
  const ny = node.y()
  const dx = nx - dragLeaderStart.x
  const dy = ny - dragLeaderStart.y
  const now = Date.now()

  const updates: WhiteboardElement[] = []
  for (const id of selectedIds.value) {
    const initial = dragGroupSnapshot.get(id)
    if (!initial) continue

    if (initial.type === 'smart-connector') {
      const startAlsoMoving = Boolean(
        initial.startBindingId && selectedIds.value.includes(initial.startBindingId)
      )
      const endAlsoMoving = Boolean(
        initial.endBindingId && selectedIds.value.includes(initial.endBindingId)
      )

      if (startAlsoMoving && endAlsoMoving) {
        // Both connected objects are moving together -> getUpdatedBoundArrows will reroute cleanly
        continue
      }

      if (startAlsoMoving || endAlsoMoving) {
        // One connected object is moving with the selection while the other connected object (or floating point)
        // stays at its world coordinate! Keep BOTH bindings intact!
        const nextConn: SmartConnectorElement = {
          ...deepClone(initial),
          updatedAt: now,
          updatedBy: currentUser.value.id
        }

        // Preserve any unbound (floating) endpoint's world position if the other bound endpoint moves:
        if (!initial.startBindingId && endAlsoMoving) {
          // Floating start moves with selection by (dx, dy)
          nextConn.x = initial.x + dx
          nextConn.y = initial.y + dy
        } else if (!initial.endBindingId && startAlsoMoving) {
          // Floating end moves with selection by (dx, dy): shift last point in world space
          const origEndWorldX = initial.x + (initial.points[initial.points.length - 2] || 0)
          const origEndWorldY = initial.y + (initial.points[initial.points.length - 1] || 0)
          const nextPts = [...initial.points]
          nextPts[nextPts.length - 2] = origEndWorldX + dx - initial.x
          nextPts[nextPts.length - 1] = origEndWorldY + dy - initial.y
          nextConn.points = nextPts
        }

        updates.push(nextConn)
        continue
      }

      // Neither bound object is selected — user explicitly dragged the connector itself away!
      updates.push({
        ...deepClone(initial),
        x: initial.x + dx,
        y: initial.y + dy,
        startBindingId: null,
        startAnchor: null,
        endBindingId: null,
        endAnchor: null,
        updatedAt: now,
        updatedBy: currentUser.value.id
      })
      continue
    }

    const moved: WhiteboardElement = {
      ...deepClone(initial),
      x: initial.x + dx,
      y: initial.y + dy,
      updatedAt: now,
      updatedBy: currentUser.value.id
    }
    updates.push(moved)
  }

  // If user grabbed the connector line directly while one/both bound shapes were co-selected,
  // snap the Konva arrow node's x/y back to its recomputed routed position so Konva's internal drag doesn't offset it
  previewElementsLive(updates)
  if (el.type === 'smart-connector') {
    const latest = elementsMap.value.get(el.id)
    if (latest && (latest.startBindingId || latest.endBindingId)) {
      node.position({ x: latest.x, y: latest.y })
    }
  }
}

function handleElementDragEnd(
  el: WhiteboardElement,
  e: Konva.KonvaEventObject<DragEvent>
) {
  e.cancelBubble = true
  if (dragGroupSnapshot && dragLeaderStart?.id === el.id) {
    finalizeGestureHistory('Move elements', dragGroupSnapshot)
    dragGroupSnapshot = null
    dragLeaderStart = null
  }
}

// Transformer resize & rotate
let transformSnapshot: Map<string, WhiteboardElement> | null = null

function handleTransformStart() {
  transformSnapshot = snapshotElementsMap()
}

function syncTransformedNodes(commitFinal: boolean) {
  const tr = transformerRef.value?.getNode()
  if (!tr) return
  const nodes = tr.nodes()
  const now = Date.now()
  const updates: WhiteboardElement[] = []

  for (const node of nodes) {
    const id = node.id()
    const orig = elementsMap.value.get(id)
    if (!orig) continue

    const sx = node.scaleX()
    const sy = node.scaleY()
    const rot = node.rotation()
    const nx = node.x()
    const ny = node.y()

    if (
      orig.type === 'card' ||
      orig.type === 'rectangle' ||
      orig.type === 'ellipse' ||
      orig.type === 'diamond' ||
      orig.type === 'triangle'
    ) {
      const minW = orig.type === 'card' ? 150 : 12
      const minH = orig.type === 'card' ? 96 : 12
      const nextW = Math.max(minW, orig.width * Math.abs(sx))
      const nextH = Math.max(minH, orig.height * Math.abs(sy))
      node.scaleX(1)
      node.scaleY(1)
      updates.push({
        ...deepClone(orig),
        x: nx,
        y: ny,
        width: nextW,
        height: nextH,
        rotation: rot,
        scaleX: 1,
        scaleY: 1,
        updatedAt: now,
        updatedBy: currentUser.value.id
      } as WhiteboardElement)
    } else if (orig.type === 'text') {
      const nextW = Math.max(40, orig.width * Math.abs(sx))
      const nextFontSize = Math.max(10, Math.round(orig.fontSize * Math.abs(sy)))
      node.scaleX(1)
      node.scaleY(1)
      updates.push({
        ...deepClone(orig),
        x: nx,
        y: ny,
        width: nextW,
        fontSize: nextFontSize,
        height: Math.max(28, orig.height * Math.abs(sy)),
        rotation: rot,
        scaleX: 1,
        scaleY: 1,
        updatedAt: now,
        updatedBy: currentUser.value.id
      })
    } else {
      // Pen / Brush / Arrow
      updates.push({
        ...deepClone(orig),
        x: nx,
        y: ny,
        rotation: rot,
        scaleX: sx,
        scaleY: sy,
        updatedAt: now,
        updatedBy: currentUser.value.id
      })
    }
  }

  if (updates.length > 0) {
    previewElementsLive(updates)
  }

  if (commitFinal && transformSnapshot) {
    finalizeGestureHistory('Transform elements', transformSnapshot)
    transformSnapshot = null
  }
}

// Inline double-click / double-tap text editing
let isNewEmptyText = false

let editorInitialText = ''

function openInlineTextEditor(el: TextElement, createdFresh = false) {
  isNewEmptyText = createdFresh
  editorInitialText = el.text
  editorOpenedAt = Date.now()
  editingTextId.value = el.id
  editingTextValue.value = el.text

  const screenX = el.x * viewport.value.scale + viewport.value.x
  const screenY = el.y * viewport.value.scale + viewport.value.y
  const scaledW = Math.max(180, el.width * viewport.value.scale)
  const scaledH = Math.max(46, el.height * viewport.value.scale)
  const scaledFont = Math.max(12, el.fontSize * viewport.value.scale)

  editingTextStyle.value = {
    left: `${screenX}px`,
    top: `${screenY}px`,
    width: `${scaledW}px`,
    minHeight: `${scaledH}px`,
    fontSize: `${scaledFont}px`,
    fontFamily: el.fontFamily,
    textAlign: el.align,
    color: el.fill || (isDark.value ? '#f8fafc' : '#0f172a'),
    transform: `rotate(${el.rotation || 0}deg)`,
    transformOrigin: 'top left'
  }

  nextTick(() => {
    requestAnimationFrame(() => {
      if (textareaRef.value) {
        textareaRef.value.focus({ preventScroll: true })
        if (!createdFresh) {
          textareaRef.value.select()
        }
      }
    })
  })
}

function handleTextareaInput() {
  if (!editingTextId.value) return
  const existing = elementsMap.value.get(editingTextId.value)
  if (!existing || existing.type !== 'text') return
  const val = editingTextValue.value
  const lines = Math.max(1, val.split('\n').length)
  const estHeight = Math.max(40, lines * existing.fontSize * 1.35 + 10)

  // Auto-grow textarea height smoothly while typing
  if (textareaRef.value) {
    textareaRef.value.style.height = 'auto'
    textareaRef.value.style.height = `${Math.max(46, textareaRef.value.scrollHeight)}px`
  }

  // Sync live typing across tabs via BroadcastChannel
  previewElementsLive([
    {
      ...deepClone(existing),
      text: val,
      height: estHeight,
      updatedAt: Date.now(),
      updatedBy: currentUser.value.id
    }
  ])
}

function handleTextareaBlur() {
  // Ignore spurious immediate blur caused by synthetic click/touchend right after opening
  if (Date.now() - editorOpenedAt < 180) {
    requestAnimationFrame(() => {
      textareaRef.value?.focus({ preventScroll: true })
    })
    return
  }
  commitInlineTextEdit()
}

function openInlineCardEditor(
  card: CardElement,
  focusField: 'title' | 'body' = 'title',
  createdFresh = false
) {
  isNewCardDraft = createdFresh
  cardInitialSnapshot = {
    title: card.title,
    body: card.body,
    height: card.height
  }
  cardEditorOpenedAt = Date.now()
  editingCardId.value = card.id
  editingCardTitle.value = card.title
  editingCardBody.value = card.body

  const scale = viewport.value.scale
  const screenX = card.x * scale + viewport.value.x
  const screenY = card.y * scale + viewport.value.y
  const scaledW = Math.max(200, card.width * scale)
  const scaledH = Math.max(115, card.height * scale)

  const bgFill =
    card.fill && card.fill !== 'transparent'
      ? card.fill
      : isDark.value
        ? '#0f172a'
        : '#ffffff'

  const txtColor = resolveCardTextColor(card)

  editingCardStyle.value = {
    left: `${screenX}px`,
    top: `${screenY}px`,
    width: `${scaledW}px`,
    minHeight: `${scaledH}px`,
    backgroundColor: bgFill,
    color: txtColor,
    borderColor: card.stroke && card.stroke !== 'transparent' ? card.stroke : '#4f46e5',
    borderRadius: `${Math.max(8, (card.cornerRadius ?? 14) * scale)}px`,
    fontFamily: card.fontFamily ?? 'Inter, system-ui, sans-serif',
    textAlign: card.align ?? 'left',
    transform: `rotate(${card.rotation || 0}deg)`,
    transformOrigin: 'top left'
  }

  nextTick(() => {
    requestAnimationFrame(() => {
      const targetInput =
        focusField === 'body' ? cardBodyTextareaRef.value : cardTitleInputRef.value
      if (targetInput) {
        targetInput.focus({ preventScroll: true })
        if (!createdFresh && targetInput.value) {
          targetInput.select()
        }
      }
    })
  })
}

function handleCardEditorInput() {
  if (!editingCardId.value) return
  const existing = elementsMap.value.get(editingCardId.value)
  if (!existing || existing.type !== 'card') return

  const titleVal = editingCardTitle.value
  const bodyVal = editingCardBody.value
  const baseFont = existing.fontSize ?? 14
  const bodyLines = Math.max(1, bodyVal.split('\n').length)
  const neededH = Math.max(existing.height, 58 + bodyLines * (baseFont * 1.45) + 22)

  if (cardBodyTextareaRef.value) {
    cardBodyTextareaRef.value.style.height = 'auto'
    cardBodyTextareaRef.value.style.height = `${Math.max(64, cardBodyTextareaRef.value.scrollHeight)}px`
  }

  previewElementsLive([
    {
      ...deepClone(existing),
      title: titleVal,
      body: bodyVal,
      height: neededH,
      updatedAt: Date.now(),
      updatedBy: currentUser.value.id
    }
  ])
}

function handleCardEditorFocusOut(e: FocusEvent) {
  if (Date.now() - cardEditorOpenedAt < 200) {
    return
  }
  const nextFocused = e.relatedTarget as Node | null
  if (cardEditorRef.value && nextFocused && cardEditorRef.value.contains(nextFocused)) {
    // Focus moved between Title input and Body textarea inside the same card editor — keep open!
    return
  }
  commitInlineCardEdit()
}

function handleCardTitleKeydown(e: KeyboardEvent) {
  e.stopPropagation()
  if (e.key === 'Escape') {
    e.preventDefault()
    commitInlineCardEdit()
  } else if (e.key === 'Enter') {
    e.preventDefault()
    cardBodyTextareaRef.value?.focus({ preventScroll: true })
  }
}

function handleCardBodyKeydown(e: KeyboardEvent) {
  e.stopPropagation()
  if (e.key === 'Escape') {
    e.preventDefault()
    commitInlineCardEdit()
  } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    e.preventDefault()
    commitInlineCardEdit()
  }
}

function commitInlineCardEdit() {
  if (!editingCardId.value) return
  const id = editingCardId.value
  const finalTitle = editingCardTitle.value
  const finalBody = editingCardBody.value
  editingCardId.value = null

  const existing = elementsMap.value.get(id)
  if (!existing || existing.type !== 'card') return

  const resolvedTitle =
    !finalTitle.trim() && !finalBody.trim() && isNewCardDraft ? 'Untitled Card' : finalTitle
  const baseFont = existing.fontSize ?? 14
  const bodyLines = Math.max(1, finalBody.split('\n').length)
  const nextHeight = Math.max(existing.height, 58 + bodyLines * (baseFont * 1.45) + 22)

  if (
    cardInitialSnapshot &&
    (resolvedTitle !== cardInitialSnapshot.title ||
      finalBody !== cardInitialSnapshot.body ||
      isNewCardDraft)
  ) {
    const revertedMap = new Map(elementsMap.value)
    revertedMap.set(id, {
      ...deepClone(existing),
      title: cardInitialSnapshot.title,
      body: cardInitialSnapshot.body,
      height: cardInitialSnapshot.height
    })
    elementsMap.value = revertedMap

    commitLocalTransaction('Edit card', (draft) => {
      const target = draft.get(id)
      if (target && target.type === 'card') {
        target.title = resolvedTitle
        target.body = finalBody
        target.height = nextHeight
        target.updatedAt = Date.now()
        target.updatedBy = currentUser.value.id
      }
    })
  }

  cardInitialSnapshot = null
  isNewCardDraft = false
}

function resolveCardTextColor(card: CardElement): string {
  if (card.textColor) return card.textColor
  const fill = (card.fill || '').toLowerCase()
  if (fill === '#0f172a' || fill === '#1e293b' || fill === '#1e1b4b') {
    return '#f8fafc'
  }
  if (fill === 'transparent') {
    return isDark.value ? '#f8fafc' : '#0f172a'
  }
  return '#0f172a'
}

function getCardHeaderHeight(card: CardElement): number {
  const titleFontSize = Math.round((card.fontSize ?? 14) * 1.18)
  return Math.min(card.height * 0.45, Math.max(38, titleFontSize + 22))
}

function handleCardDblClick(
  card: CardElement,
  e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>
) {
  if (isReadOnly.value) return
  if (e) e.cancelBubble = true
  const world = getStagePointerWorld()
  const headerH = getCardHeaderHeight(card)
  const focusField: 'title' | 'body' =
    world && world.y - card.y > headerH ? 'body' : 'title'
  openInlineCardEditor(card, focusField, false)
}

function getShapeCaptionBox(el: BoxElement): { x: number; y: number; width: number; height: number } {
  const w = el.width
  const h = el.height
  if (el.type === 'triangle') {
    const padX = Math.max(12, w * 0.2)
    const topY = h * 0.34
    return {
      x: padX,
      y: topY,
      width: Math.max(24, w - padX * 2),
      height: Math.max(20, h - topY - Math.max(8, h * 0.08))
    }
  }
  if (el.type === 'diamond') {
    const padX = Math.max(12, w * 0.2)
    const padY = Math.max(10, h * 0.2)
    return {
      x: padX,
      y: padY,
      width: Math.max(24, w - padX * 2),
      height: Math.max(20, h - padY * 2)
    }
  }
  if (el.type === 'ellipse') {
    const padX = Math.max(12, w * 0.14)
    const padY = Math.max(10, h * 0.14)
    return {
      x: padX,
      y: padY,
      width: Math.max(24, w - padX * 2),
      height: Math.max(20, h - padY * 2)
    }
  }
  // rectangle
  const padX = 12
  const padY = 10
  return {
    x: padX,
    y: padY,
    width: Math.max(24, w - padX * 2),
    height: Math.max(20, h - padY * 2)
  }
}

function resolveBoxCaptionColor(el: BoxElement): string {
  if (el.captionColor) return el.captionColor
  const fill = (el.fill || '').toLowerCase()
  if (fill === '#0f172a' || fill === '#1e293b' || fill === '#1e1b4b') {
    return '#f8fafc'
  }
  if (fill === 'transparent') {
    if (el.stroke && el.stroke !== 'transparent') {
      return el.stroke
    }
    return isDark.value ? '#f8fafc' : '#0f172a'
  }
  return '#0f172a'
}

function openInlineCaptionEditor(el: BoxElement) {
  captionInitialValue = el.caption ?? ''
  captionEditorOpenedAt = Date.now()
  editingCaptionId.value = el.id
  editingCaptionValue.value = el.caption ?? ''

  const scale = viewport.value.scale
  const cBox = getShapeCaptionBox(el)
  const rad = ((el.rotation || 0) * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)

  // Rotate caption box top-left around shape group origin (el.x, el.y)
  const worldLeft = el.x + cBox.x * cos - cBox.y * sin
  const worldTop = el.y + cBox.x * sin + cBox.y * cos

  const screenX = worldLeft * scale + viewport.value.x
  const screenY = worldTop * scale + viewport.value.y
  const scaledW = Math.max(110, cBox.width * scale)
  const scaledH = Math.max(38, cBox.height * scale)
  const scaledFont = Math.max(12, (el.fontSize ?? 16) * scale)

  editingCaptionStyle.value = {
    left: `${screenX}px`,
    top: `${screenY}px`,
    width: `${scaledW}px`,
    height: `${scaledH}px`,
    fontSize: `${scaledFont}px`,
    fontFamily: el.fontFamily ?? 'Inter, system-ui, sans-serif',
    textAlign: el.align ?? 'center',
    color: resolveBoxCaptionColor(el),
    transform: `rotate(${el.rotation || 0}deg)`,
    transformOrigin: 'top left'
  }

  nextTick(() => {
    requestAnimationFrame(() => {
      if (captionTextareaRef.value) {
        captionTextareaRef.value.focus({ preventScroll: true })
        if (captionTextareaRef.value.value) {
          captionTextareaRef.value.select()
        }
      }
    })
  })
}

function handleCaptionInput() {
  if (!editingCaptionId.value) return
  const existing = elementsMap.value.get(editingCaptionId.value)
  if (
    !existing ||
    (existing.type !== 'rectangle' &&
      existing.type !== 'ellipse' &&
      existing.type !== 'diamond' &&
      existing.type !== 'triangle')
  ) {
    return
  }

  previewElementsLive([
    {
      ...deepClone(existing),
      caption: editingCaptionValue.value,
      updatedAt: Date.now(),
      updatedBy: currentUser.value.id
    }
  ])
}

function handleCaptionBlur() {
  if (Date.now() - captionEditorOpenedAt < 180) {
    requestAnimationFrame(() => {
      captionTextareaRef.value?.focus({ preventScroll: true })
    })
    return
  }
  commitInlineCaptionEdit()
}

function handleCaptionKeydown(e: KeyboardEvent) {
  e.stopPropagation()
  if (e.key === 'Escape') {
    e.preventDefault()
    commitInlineCaptionEdit()
  } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    e.preventDefault()
    commitInlineCaptionEdit()
  }
}

function commitInlineCaptionEdit() {
  if (!editingCaptionId.value) return
  const id = editingCaptionId.value
  const val = editingCaptionValue.value
  editingCaptionId.value = null

  const existing = elementsMap.value.get(id)
  if (
    !existing ||
    (existing.type !== 'rectangle' &&
      existing.type !== 'ellipse' &&
      existing.type !== 'diamond' &&
      existing.type !== 'triangle')
  ) {
    return
  }

  if (val !== captionInitialValue) {
    const revertedMap = new Map(elementsMap.value)
    revertedMap.set(id, {
      ...deepClone(existing),
      caption: captionInitialValue
    })
    elementsMap.value = revertedMap

    commitLocalTransaction('Edit shape caption', (draft) => {
      const target = draft.get(id)
      if (
        target &&
        (target.type === 'rectangle' ||
          target.type === 'ellipse' ||
          target.type === 'diamond' ||
          target.type === 'triangle')
      ) {
        target.caption = val
        target.updatedAt = Date.now()
        target.updatedBy = currentUser.value.id
      }
    })
  }
}

function handleElementDblClick(el: WhiteboardElement) {
  if (isReadOnly.value) return
  if (el.type === 'card') {
    handleCardDblClick(el)
    return
  }
  if (el.type === 'text') {
    openInlineTextEditor(el, false)
    return
  }
  // Double-clicking Rectangle, Ellipse, Diamond, or Triangle edits its built-in v-group caption!
  if (
    el.type === 'rectangle' ||
    el.type === 'ellipse' ||
    el.type === 'diamond' ||
    el.type === 'triangle'
  ) {
    setSelection([el.id])
    openInlineCaptionEditor(el)
  }
}

function commitInlineTextEdit() {
  if (!editingTextId.value) return
  const id = editingTextId.value
  const val = editingTextValue.value
  editingTextId.value = null

  const existing = elementsMap.value.get(id)
  if (!existing || existing.type !== 'text') return

  if (!val.trim()) {
    commitLocalTransaction('Remove empty text', (draft) => {
      draft.delete(id)
    })
    setSelection([])
    isNewEmptyText = false
    return
  }

  const lines = val.split('\n').length
  const estHeight = Math.max(existing.height, lines * existing.fontSize * 1.35 + 8)

  if (val !== editorInitialText || isNewEmptyText) {
    // Restore editorInitialText into elementsMap first so commitLocalTransaction captures accurate before/after diff
    const revertedMap = new Map(elementsMap.value)
    revertedMap.set(id, {
      ...deepClone(existing),
      text: editorInitialText
    })
    elementsMap.value = revertedMap

    commitLocalTransaction('Edit text', (draft) => {
      const target = draft.get(id)
      if (target && target.type === 'text') {
        target.text = val
        target.height = estHeight
        target.updatedAt = Date.now()
        target.updatedBy = currentUser.value.id
      }
    })
  }
  isNewEmptyText = false
}

function handleTextareaKeydown(e: KeyboardEvent) {
  e.stopPropagation()
  if (e.key === 'Escape') {
    commitInlineTextEdit()
  } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    commitInlineTextEdit()
  }
}

// Shape render helper configs
function isDraggableElement(): boolean {
  return (
    !isReadOnly.value &&
    activeTool.value === 'select' &&
    !isSpacePressed.value &&
    !editingTextId.value &&
    !editingCaptionId.value &&
    !editingCardId.value
  )
}

function isConnectorDraggable(conn: SmartConnectorElement): boolean {
  if (!isDraggableElement()) return false
  // When a bound Smart Connector is co-selected alongside one or both of its bound objects,
  // let the bound objects drive the drag or keep connector position locked to its routed ports
  if (selectedIds.value.length > 1 && selectedIds.value.includes(conn.id)) {
    const startCoSelected = Boolean(
      conn.startBindingId && selectedIds.value.includes(conn.startBindingId)
    )
    const endCoSelected = Boolean(
      conn.endBindingId && selectedIds.value.includes(conn.endBindingId)
    )
    if (startCoSelected || endCoSelected) {
      return false
    }
  }
  return true
}

function startDragConnectorEndpoint(
  connector: SmartConnectorElement,
  end: 'start' | 'end',
  e: Konva.KonvaEventObject<MouseEvent | TouchEvent>
) {
  if (isReadOnly.value) return
  e.cancelBubble = true
  gestureBeforeSnapshot = snapshotElementsMap()
  draggingConnectorEndpoint.value = {
    connectorId: connector.id,
    end
  }
}

function getConnectorStartWorld(conn: SmartConnectorElement) {
  return {
    x: conn.x + (conn.points[0] || 0),
    y: conn.y + (conn.points[1] || 0)
  }
}

function getConnectorEndWorld(conn: SmartConnectorElement) {
  return {
    x: conn.x + (conn.points[conn.points.length - 2] || 0),
    y: conn.y + (conn.points[conn.points.length - 1] || 0)
  }
}

function getDiamondSceneFunc(el: BoxElement) {
  return (ctx: Konva.Context, shape: Konva.Shape) => {
    const w = el.width
    const h = el.height
    ctx.beginPath()
    ctx.moveTo(w / 2, 0)
    ctx.lineTo(w, h / 2)
    ctx.lineTo(w / 2, h)
    ctx.lineTo(0, h / 2)
    ctx.closePath()
    ctx.fillStrokeShape(shape)
  }
}

function getTriangleSceneFunc(el: BoxElement) {
  return (ctx: Konva.Context, shape: Konva.Shape) => {
    const w = el.width
    const h = el.height
    ctx.beginPath()
    ctx.moveTo(w / 2, 0)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.closePath()
    ctx.fillStrokeShape(shape)
  }
}

function resolveShapeStroke(el: WhiteboardElement): string | undefined {
  if (hoveredBindTargetId.value === el.id) return '#3b82f6'
  return el.stroke === 'transparent' ? undefined : el.stroke
}

function resolveShapeStrokeWidth(el: WhiteboardElement): number {
  if (hoveredBindTargetId.value === el.id) return (el.strokeWidth || 2) + 2
  return el.stroke === 'transparent' ? 0 : el.strokeWidth
}

// Fit all elements or reset view
function zoomIn() {
  zoomAroundCenter(1.2)
}

function zoomOut() {
  zoomAroundCenter(1 / 1.2)
}

function resetZoom() {
  const oldScale = viewport.value.scale
  const cx = stageWidth.value / 2
  const cy = stageHeight.value / 2
  const worldCenter = {
    x: (cx - viewport.value.x) / oldScale,
    y: (cy - viewport.value.y) / oldScale
  }
  viewport.value = {
    scale: 1,
    x: cx - worldCenter.x,
    y: cy - worldCenter.y
  }
}

function zoomAroundCenter(factor: number) {
  const oldScale = viewport.value.scale
  const newScale = Math.min(5, Math.max(0.1, oldScale * factor))
  const cx = stageWidth.value / 2
  const cy = stageHeight.value / 2
  const pointTo = {
    x: (cx - viewport.value.x) / oldScale,
    y: (cy - viewport.value.y) / oldScale
  }
  viewport.value = {
    scale: newScale,
    x: cx - pointTo.x * newScale,
    y: cy - pointTo.y * newScale
  }
}

function fitToScreen() {
  console.log('fitToScreen:' , stageWidth.value)
  const bounds = getCombinedBounds(sortedElements.value)
  if (!bounds) {
    viewport.value = { x: 60, y: 40, scale: 1 }
    return
  }
  const pad = 20
  const availW = Math.max(200, stageWidth.value - pad * 2)
  const availH = Math.max(200, stageHeight.value - pad * 2)
  const scale = Math.min(2, Math.max(0.15, Math.min(availW / bounds.width, availH / bounds.height)))
  viewport.value = {
    scale,
    x: (stageWidth.value - bounds.width * scale) / 2 - bounds.x * scale,
    y: (stageHeight.value - bounds.height * scale) / 2 - bounds.y * scale
  }
}

/**
 * High-resolution PNG export of the entire whiteboard content with clean background.
 */
function exportAsPng(boardName: string): boolean {
  const contentLayer = contentLayerRef.value?.getNode()
  const tr = transformerRef.value?.getNode()
  if (!contentLayer) return false

  const bounds = getCombinedBounds(sortedElements.value)
  const prevNodes = tr ? [...tr.nodes()] : []
  if (tr) tr.nodes([])

  const pad = 48
  const exportRegion = bounds
    ? {
        x: bounds.x - pad,
        y: bounds.y - pad,
        width: bounds.width + pad * 2,
        height: bounds.height + pad * 2
      }
    : {
        x: -viewport.value.x / viewport.value.scale,
        y: -viewport.value.y / viewport.value.scale,
        width: stageWidth.value / viewport.value.scale,
        height: stageHeight.value / viewport.value.scale
      }

  // Create a temporary offscreen Konva stage so export is 1:1 unzoomed crisp 2x PNG with solid background
  const offContainer = document.createElement('div')
  const offStage = new Konva.Stage({
    container: offContainer,
    width: Math.min(4096, Math.max(400, exportRegion.width)),
    height: Math.min(4096, Math.max(300, exportRegion.height))
  })

  const bgLayer = new Konva.Layer()
  bgLayer.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width: offStage.width(),
      height: offStage.height(),
      fill: isDark.value ? '#0f172a' : '#f8fafc'
    })
  )
  offStage.add(bgLayer)

  const clonedLayer = contentLayer.clone()
  // Remove transformer from cloned layer if present
  clonedLayer.find('Transformer').forEach((n) => n.destroy())
  clonedLayer.position({
    x: -exportRegion.x,
    y: -exportRegion.y
  })
  clonedLayer.scale({ x: 1, y: 1 })
  offStage.add(clonedLayer)
  offStage.draw()

  const dataUrl = offStage.toDataURL({
    pixelRatio: 2,
    mimeType: 'image/png'
  })

  offStage.destroy()

  if (tr) {
    tr.nodes(prevNodes)
    contentLayer.batchDraw()
  }

  const link = document.createElement('a')
  const slug = boardName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'whiteboard'
  link.download = `${slug}-${new Date().toISOString().slice(0, 10)}.png`
  link.href = dataUrl
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  return true
}

// Resize & Spacebar listeners
function handleResize() {
  if (!containerRef.value) return
  stageWidth.value = containerRef.value.clientWidth || window.innerWidth
  stageHeight.value = containerRef.value.clientHeight || window.innerHeight
  setViewportDimensions(stageWidth.value, stageHeight.value)
}

function handleWindowKeyDown(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) {
    return
  }
  if (e.code === 'Space') {
    e.preventDefault()
    isSpacePressed.value = true
  }
}

function handleWindowKeyUp(e: KeyboardEvent) {
  if (e.code === 'Space') {
    isSpacePressed.value = false
    isPanning.value = false
  }
}

onMounted(() => {
  handleResize()
  window.addEventListener('resize', handleResize)
  window.addEventListener('keydown', handleWindowKeyDown)
  window.addEventListener('keyup', handleWindowKeyUp)
  emit('canvas-ready')
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('keydown', handleWindowKeyDown)
  window.removeEventListener('keyup', handleWindowKeyUp)
})

defineExpose({
  stageWidth,
  stageHeight,
  zoomIn,
  zoomOut,
  resetZoom,
  fitToScreen,
  exportAsPng
})
</script>

<template>
  <main
    id="whiteboard-canvas-container"
    ref="containerRef"
    class="relative h-full w-full overflow-hidden transition-colors duration-200"
    :class="[
      isDark ? 'bg-slate-950' : 'bg-slate-50',
      canvasCursorClass
    ]"
    :style="dotGridStyle"
    @contextmenu.prevent
  >
    <v-stage
      ref="stageRef"
      :config="{
        width: wbStore.boardWidth,
        height: wbStore.boardHeight
      }"
      @mousedown="handlePointerDown"
      @mousemove="handlePointerMove"
      @mouseup="handlePointerUp"
      @mouseleave="handleMouseLeave"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
      @wheel="handleWheel"
    >
      <!-- Main World-Space Content Layer -->
      <v-layer
        ref="contentLayerRef"
        :config="{
          x: viewport.x,
          y: viewport.y,
          scaleX: viewport.scale,
          scaleY: viewport.scale
        }"
      >
        <template v-for="el in sortedElements" :key="el.id">
          <!-- Card (Rectangle with editable Title + Body) -->
          <v-group
            v-if="el.type === 'card'"
            :config="{
              id: el.id,
              x: el.x,
              y: el.y,
              width: el.width,
              height: el.height,
              rotation: el.rotation,
              scaleX: el.scaleX,
              scaleY: el.scaleY,
              opacity: editingCardId === el.id ? 0.15 : el.opacity,
              draggable: isDraggableElement(),
              clipFunc: (ctx: Konva.Context) => {
                const r = el.cornerRadius ?? 14
                const w = el.width
                const h = el.height
                ctx.beginPath()
                ctx.roundRect(0, 0, w, h, r)
                ctx.closePath()
              }
            }"
            @mousedown="handleElementPointerDown(el, $event)"
            @touchstart="handleElementPointerDown(el, $event)"
            @dblclick="handleCardDblClick(el, $event)"
            @dbltap="handleCardDblClick(el, $event)"
            @dragstart="handleElementDragStart(el, $event)"
            @dragmove="handleElementDragMove(el, $event)"
            @dragend="handleElementDragEnd(el, $event)"
          >
            <!-- Card Background & Border -->
            <v-rect
              :config="{
                x: 0,
                y: 0,
                width: el.width,
                height: el.height,
                cornerRadius: el.cornerRadius ?? 14,
                fill: el.fill === 'transparent' ? undefined : el.fill,
                stroke: resolveShapeStroke(el),
                strokeWidth: resolveShapeStrokeWidth(el),
                shadowColor: 'rgba(15, 23, 42, 0.12)',
                shadowBlur: 12,
                shadowOffsetY: 4,
                perfectDrawEnabled: false
              }"
            />

            <!-- Subtle Top Accent Strip -->
            <v-rect
              :config="{
                x: 0,
                y: 0,
                width: el.width,
                height: getCardHeaderHeight(el),
                fill:
                  el.stroke && el.stroke !== 'transparent'
                    ? `${el.stroke}14`
                    : 'rgba(99, 102, 241, 0.08)',
                listening: false
              }"
            />

            <!-- Header Divider Line -->
            <v-line
              :config="{
                points: [12, getCardHeaderHeight(el), Math.max(12, el.width - 12), getCardHeaderHeight(el)],
                stroke:
                  el.stroke && el.stroke !== 'transparent'
                    ? `${el.stroke}40`
                    : 'rgba(148, 163, 184, 0.35)',
                strokeWidth: 1,
                listening: false
              }"
            />

            <!-- Card Title Text -->
            <v-text
              :config="{
                x: 14,
                y: 11,
                width: Math.max(40, el.width - 28),
                height: Math.max(20, getCardHeaderHeight(el) - 16),
                text: el.title || 'Card Title',
                fontSize: Math.round((el.fontSize ?? 14) * 1.18),
                fontStyle: 'bold',
                fontFamily: el.fontFamily ?? 'Inter, system-ui, sans-serif',
                align: el.align ?? 'left',
                verticalAlign: 'middle',
                ellipsis: true,
                wrap: 'none',
                fill: el.title ? resolveCardTextColor(el) : 'rgba(100, 116, 139, 0.65)',
                listening: false
              }"
            />

            <!-- Card Body Text -->
            <v-text
              :config="{
                x: 14,
                y: getCardHeaderHeight(el) + 10,
                width: Math.max(40, el.width - 28),
                height: Math.max(24, el.height - getCardHeaderHeight(el) - 20),
                text: el.body || 'Double-click to edit title & body...',
                fontSize: el.fontSize ?? 14,
                fontFamily: el.fontFamily ?? 'Inter, system-ui, sans-serif',
                align: el.align ?? 'left',
                lineHeight: 1.4,
                wrap: 'word',
                ellipsis: true,
                fill: el.body ? resolveCardTextColor(el) : 'rgba(100, 116, 139, 0.55)',
                opacity: el.body ? 0.9 : 0.75,
                listening: false
              }"
            />
          </v-group>

          <!-- Rectangle, Ellipse, Diamond & Triangle (Rendered via v-group with Shape + Caption) -->
          <v-group
            v-else-if="
              el.type === 'rectangle' ||
              el.type === 'ellipse' ||
              el.type === 'diamond' ||
              el.type === 'triangle'
            "
            :config="{
              id: el.id,
              x: el.x,
              y: el.y,
              width: el.width,
              height: el.height,
              rotation: el.rotation,
              scaleX: el.scaleX,
              scaleY: el.scaleY,
              opacity: el.opacity,
              draggable: isDraggableElement()
            }"
            @mousedown="handleElementPointerDown(el, $event)"
            @touchstart="handleElementPointerDown(el, $event)"
            @dblclick="handleElementDblClick(el)"
            @dbltap="handleElementDblClick(el)"
            @dragstart="handleElementDragStart(el, $event)"
            @dragmove="handleElementDragMove(el, $event)"
            @dragend="handleElementDragEnd(el, $event)"
          >
            <!-- Rectangle Shape -->
            <v-rect
              v-if="el.type === 'rectangle'"
              :config="{
                x: 0,
                y: 0,
                width: el.width,
                height: el.height,
                cornerRadius: el.cornerRadius ?? 10,
                fill: el.fill === 'transparent' ? undefined : el.fill,
                stroke: resolveShapeStroke(el),
                strokeWidth: resolveShapeStrokeWidth(el),
                perfectDrawEnabled: false
              }"
            />

            <!-- Ellipse Shape (local top-left 0,0 via offsetX/offsetY) -->
            <v-ellipse
              v-else-if="el.type === 'ellipse'"
              :config="{
                x: 0,
                y: 0,
                radiusX: el.width / 2,
                radiusY: el.height / 2,
                offsetX: -el.width / 2,
                offsetY: -el.height / 2,
                fill: el.fill === 'transparent' ? undefined : el.fill,
                stroke: resolveShapeStroke(el),
                strokeWidth: resolveShapeStrokeWidth(el),
                perfectDrawEnabled: false
              }"
            />

            <!-- Diamond Shape -->
            <v-shape
              v-else-if="el.type === 'diamond'"
              :config="{
                x: 0,
                y: 0,
                width: el.width,
                height: el.height,
                fill: el.fill === 'transparent' ? undefined : el.fill,
                stroke: resolveShapeStroke(el),
                strokeWidth: resolveShapeStrokeWidth(el),
                sceneFunc: getDiamondSceneFunc(el),
                perfectDrawEnabled: false
              }"
            />

            <!-- Triangle Shape -->
            <v-shape
              v-else-if="el.type === 'triangle'"
              :config="{
                x: 0,
                y: 0,
                width: el.width,
                height: el.height,
                fill: el.fill === 'transparent' ? undefined : el.fill,
                stroke: resolveShapeStroke(el),
                strokeWidth: resolveShapeStrokeWidth(el),
                sceneFunc: getTriangleSceneFunc(el),
                perfectDrawEnabled: false
              }"
            />

            <!-- Shape Caption Text inside v-group -->
            <v-text
              v-if="el.caption && editingCaptionId !== el.id"
              :config="{
                x: getShapeCaptionBox(el).x,
                y: getShapeCaptionBox(el).y,
                width: getShapeCaptionBox(el).width,
                height: getShapeCaptionBox(el).height,
                text: el.caption,
                fontSize: el.fontSize ?? 16,
                fontFamily: el.fontFamily ?? 'Inter, system-ui, sans-serif',
                align: el.align ?? 'center',
                verticalAlign: 'middle',
                lineHeight: 1.28,
                wrap: 'word',
                ellipsis: true,
                fill: resolveBoxCaptionColor(el),
                listening: false
              }"
            />
          </v-group>

          <!-- Straight Line -->
          <v-line
            v-else-if="el.type === 'line'"
            :config="{
              id: el.id,
              x: el.x,
              y: el.y,
              points: el.points,
              lineCap: 'round',
              lineJoin: 'round',
              rotation: el.rotation,
              scaleX: el.scaleX,
              scaleY: el.scaleY,
              stroke: el.stroke === 'transparent' ? undefined : el.stroke,
              strokeWidth: el.stroke === 'transparent' ? 0 : el.strokeWidth,
              hitStrokeWidth: Math.max(18, el.strokeWidth + 10),
              opacity: el.opacity,
              draggable: isDraggableElement(),
              perfectDrawEnabled: false
            }"
            @mousedown="handleElementPointerDown(el, $event)"
            @touchstart="handleElementPointerDown(el, $event)"
            @dragstart="handleElementDragStart(el, $event)"
            @dragmove="handleElementDragMove(el, $event)"
            @dragend="handleElementDragEnd(el, $event)"
          />

          <!-- Text -->
          <v-text
            v-else-if="el.type === 'text'"
            :config="{
              id: el.id,
              x: el.x,
              y: el.y,
              width: el.width,
              text: el.text,
              fontSize: el.fontSize,
              fontFamily: el.fontFamily,
              align: el.align,
              lineHeight: 1.3,
              rotation: el.rotation,
              scaleX: el.scaleX,
              scaleY: el.scaleY,
              fill: el.fill,
              opacity: editingTextId === el.id ? 0 : el.opacity,
              draggable: isDraggableElement()
            }"
            @mousedown="handleElementPointerDown(el, $event)"
            @touchstart="handleElementPointerDown(el, $event)"
            @dblclick="handleElementDblClick(el)"
            @dbltap="handleElementDblClick(el)"
            @dragstart="handleElementDragStart(el, $event)"
            @dragmove="handleElementDragMove(el, $event)"
            @dragend="handleElementDragEnd(el, $event)"
          />

          <!-- Freehand Pen & Highlighter Brush -->
          <v-line
            v-else-if="el.type === 'pen' || el.type === 'brush'"
            :config="{
              id: el.id,
              x: el.x,
              y: el.y,
              points: el.points,
              tension: el.tension,
              lineCap: 'round',
              lineJoin: 'round',
              rotation: el.rotation,
              scaleX: el.scaleX,
              scaleY: el.scaleY,
              stroke: el.stroke === 'transparent' ? undefined : el.stroke,
              strokeWidth: el.stroke === 'transparent' ? 0 : el.strokeWidth,
              hitStrokeWidth: Math.max(18, el.strokeWidth + 10),
              opacity: el.opacity,
              draggable: isDraggableElement(),
              perfectDrawEnabled: false
            }"
            @mousedown="handleElementPointerDown(el, $event)"
            @touchstart="handleElementPointerDown(el, $event)"
            @dragstart="handleElementDragStart(el, $event)"
            @dragmove="handleElementDragMove(el, $event)"
            @dragend="handleElementDragEnd(el, $event)"
          />

          <!-- Smart Connector Arrow -->
          <v-arrow
            v-else-if="el.type === 'smart-connector'"
            :config="{
              id: el.id,
              x: el.x,
              y: el.y,
              points: el.points,
              pointerLength: el.pointerLength ?? 12,
              pointerWidth: el.pointerWidth ?? 12,
              pointerAtBeginning: Boolean(el.startArrowhead),
              pointerAtEnding: el.endArrowhead !== false,
              lineCap: 'round',
              lineJoin: 'round',
              rotation: el.rotation,
              scaleX: el.scaleX,
              scaleY: el.scaleY,
              stroke: el.stroke === 'transparent' ? undefined : el.stroke,
              fill: el.stroke === 'transparent' ? undefined : el.stroke,
              strokeWidth: el.stroke === 'transparent' ? 0 : el.strokeWidth,
              hitStrokeWidth: Math.max(20, el.strokeWidth + 12),
              opacity: el.opacity,
              dash: el.dashed ? [8, 6] : undefined,
              draggable: isConnectorDraggable(el)
            }"
            @mousedown="handleElementPointerDown(el, $event)"
            @touchstart="handleElementPointerDown(el, $event)"
            @dragstart="handleElementDragStart(el, $event)"
            @dragmove="handleElementDragMove(el, $event)"
            @dragend="handleElementDragEnd(el, $event)"
          />
        </template>

        <!-- Smart Connector Anchor Ports on Connectable Shapes -->
        <template v-if="showConnectorAnchorPorts">
          <template v-for="shape in connectableShapes" :key="`ports_${shape.id}`">
            <v-circle
              v-for="port in getShapeAnchorPorts(shape)"
              :key="`port_${shape.id}_${port.side}`"
              :config="{
                x: port.x,
                y: port.y,
                radius:
                  (hoveredBindTargetId === shape.id && hoveredAnchorSide === port.side ? 7.5 : 5) /
                  viewport.scale,
                fill:
                  hoveredBindTargetId === shape.id && hoveredAnchorSide === port.side
                    ? '#3b82f6'
                    : '#ffffff',
                stroke: '#3b82f6',
                strokeWidth: 2 / viewport.scale,
                listening: false
              }"
            />
          </template>
        </template>

        <!-- Selected Smart Connector Draggable Start & End Handles -->
        <template v-if="singleSelectedConnector">
          <v-circle
            :config="{
              x: getConnectorStartWorld(singleSelectedConnector).x,
              y: getConnectorStartWorld(singleSelectedConnector).y,
              radius: 6.5 / viewport.scale,
              fill: singleSelectedConnector.startBindingId ? '#10b981' : '#ffffff',
              stroke: '#4f46e5',
              strokeWidth: 2.2 / viewport.scale,
              hitStrokeWidth: 16 / viewport.scale
            }"
            @mousedown="startDragConnectorEndpoint(singleSelectedConnector, 'start', $event)"
            @touchstart="startDragConnectorEndpoint(singleSelectedConnector, 'start', $event)"
          />
          <v-circle
            :config="{
              x: getConnectorEndWorld(singleSelectedConnector).x,
              y: getConnectorEndWorld(singleSelectedConnector).y,
              radius: 6.5 / viewport.scale,
              fill: singleSelectedConnector.endBindingId ? '#10b981' : '#ffffff',
              stroke: '#4f46e5',
              strokeWidth: 2.2 / viewport.scale,
              hitStrokeWidth: 16 / viewport.scale
            }"
            @mousedown="startDragConnectorEndpoint(singleSelectedConnector, 'end', $event)"
            @touchstart="startDragConnectorEndpoint(singleSelectedConnector, 'end', $event)"
          />
        </template>

        <!-- Remote Peer Selection Highlights -->
        <template v-for="peer in activePeers" :key="`sel_${peer.id}`">
          <template v-for="selId in peer.selectedIds" :key="`${peer.id}_${selId}`">
            <v-rect
              v-if="elementsMap.get(selId)"
              :config="{
                x: getElementBounds(elementsMap.get(selId)!).x - 4,
                y: getElementBounds(elementsMap.get(selId)!).y - 4,
                width: getElementBounds(elementsMap.get(selId)!).width + 8,
                height: getElementBounds(elementsMap.get(selId)!).height + 8,
                stroke: peer.color,
                strokeWidth: 1.5 / viewport.scale,
                dash: [5 / viewport.scale, 4 / viewport.scale],
                cornerRadius: 6 / viewport.scale,
                listening: false
              }"
            />
          </template>
        </template>

        <!-- Marquee Selection Rectangle -->
        <v-rect
          v-if="marquee.active"
          :config="{
            x: marquee.x,
            y: marquee.y,
            width: marquee.width,
            height: marquee.height,
            fill: 'rgba(79, 70, 229, 0.12)',
            stroke: '#4f46e5',
            strokeWidth: 1.5 / viewport.scale,
            dash: [6 / viewport.scale, 4 / viewport.scale],
            listening: false
          }"
        />

        <!-- Eraser Swipe Trail -->
        <v-line
          v-if="isErasing && eraserTrail.length >= 4"
          :config="{
            points: eraserTrail,
            stroke: '#f43f5e',
            strokeWidth: 10 / viewport.scale,
            lineCap: 'round',
            lineJoin: 'round',
            opacity: 0.45,
            tension: 0.4,
            listening: false
          }"
        />

        <!-- Konva Transformer (Resize + Rotate Handles) -->
        <v-transformer
          ref="transformerRef"
          :config="{
            rotateEnabled: true,
            anchorSize: 9,
            anchorCornerRadius: 3,
            anchorStroke: '#4f46e5',
            anchorFill: '#ffffff',
            borderStroke: '#4f46e5',
            borderDash: [4, 3],
            padding: 4,
            ignoreStroke: true,
            keepRatio: false
          }"
          @transformstart="handleTransformStart"
          @transform="syncTransformedNodes(false)"
          @transformend="syncTransformedNodes(true)"
        />
      </v-layer>
    </v-stage>

    <!-- Live Collaborator Cursors Overlay (crisp HTML/SVG independent of canvas zoom) -->
    <div class="pointer-events-none absolute inset-0 overflow-hidden z-20">
      <template v-for="peer in activePeers" :key="peer.id">
        <div
          v-if="peer.cursorX !== null && peer.cursorY !== null"
          class="absolute left-0 top-0 transition-transform duration-75 ease-out will-change-transform"
          :style="{
            transform: `translate3d(${peer.cursorX * viewport.scale + viewport.x}px, ${peer.cursorY * viewport.scale + viewport.y}px, 0)`
          }"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            class="drop-shadow-md -translate-x-0.5 -translate-y-0.5"
          >
            <path
              d="M4 3L11.5 20.5L14.2 13.8L21 11L4 3Z"
              :fill="peer.color"
              stroke="#ffffff"
              stroke-width="1.8"
              stroke-linejoin="round"
            />
          </svg>
          <div
            class="ml-3 -mt-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold text-white shadow-md"
            :style="{ backgroundColor: peer.color }"
          >
            {{ peer.name }}
          </div>
        </div>
      </template>
    </div>

    <!-- Inline Text Editing Overlay -->
    <textarea
      v-if="editingTextId"
      id="inline-text-editor"
      ref="textareaRef"
      v-model="editingTextValue"
      :style="editingTextStyle"
      placeholder="Type text... (Esc or click outside to finish)"
      class="pointer-events-auto select-text absolute z-40 resize-none rounded-lg border-2 border-indigo-500 bg-white/95 px-2 py-1 leading-snug shadow-xl outline-none dark:bg-slate-900/95"
      @mousedown.stop
      @touchstart.stop
      @input="handleTextareaInput"
      @blur="handleTextareaBlur"
      @keydown="handleTextareaKeydown"
    />

    <!-- Inline Shape Caption Editing Overlay -->
    <textarea
      v-if="editingCaptionId"
      id="inline-caption-editor"
      ref="captionTextareaRef"
      v-model="editingCaptionValue"
      :style="editingCaptionStyle"
      placeholder="Type caption... (Esc or click outside)"
      class="pointer-events-auto select-text absolute z-40 resize-none rounded-lg border-2 border-indigo-500 bg-white/85 px-2 py-1.5 leading-snug shadow-lg backdrop-blur-xs outline-none dark:bg-slate-900/85"
      @mousedown.stop
      @touchstart.stop
      @input="handleCaptionInput"
      @blur="handleCaptionBlur"
      @keydown="handleCaptionKeydown"
    />

    <!-- Inline Card (Title + Body) Editing Overlay -->
    <div
      v-if="editingCardId"
      id="inline-card-editor"
      ref="cardEditorRef"
      :style="editingCardStyle"
      class="pointer-events-auto select-text absolute z-40 flex flex-col overflow-hidden border-2 shadow-2xl ring-4 ring-indigo-500/20"
      @mousedown.stop
      @touchstart.stop
      @focusout="handleCardEditorFocusOut"
    >
      <div class="border-b border-slate-300/60 bg-indigo-500/8 px-3.5 py-2 dark:border-slate-700/60">
        <input
          id="inline-card-title-input"
          ref="cardTitleInputRef"
          v-model="editingCardTitle"
          type="text"
          placeholder="Card Title (Press Enter for body)"
          class="select-text w-full bg-transparent font-bold outline-none placeholder:font-medium placeholder:text-slate-400"
          :style="{
            fontSize: `${Math.max(13, Math.round(((elementsMap.get(editingCardId) as CardElement | undefined)?.fontSize ?? 14) * 1.18 * viewport.scale))}px`,
            textAlign: (elementsMap.get(editingCardId) as CardElement | undefined)?.align ?? 'left'
          }"
          @input="handleCardEditorInput"
          @keydown="handleCardTitleKeydown"
        />
      </div>
      <div class="flex flex-1 flex-col px-3.5 py-2.5">
        <textarea
          id="inline-card-body-textarea"
          ref="cardBodyTextareaRef"
          v-model="editingCardBody"
          placeholder="Write card details or notes... (Esc or click outside to save)"
          class="select-text w-full flex-1 resize-none bg-transparent leading-relaxed outline-none placeholder:text-slate-400"
          :style="{
            fontSize: `${Math.max(12, Math.round(((elementsMap.get(editingCardId) as CardElement | undefined)?.fontSize ?? 14) * viewport.scale))}px`,
            textAlign: (elementsMap.get(editingCardId) as CardElement | undefined)?.align ?? 'left'
          }"
          @input="handleCardEditorInput"
          @keydown="handleCardBodyKeydown"
        />
      </div>
    </div>
  </main>
</template>
