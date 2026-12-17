<template>
  <section
    id="canvas-workspace"
    ref="containerRef"
    class="relative w-full h-full overflow-hidden select-none"
    :class="[
      store.isDark ? 'bg-slate-950' : 'bg-slate-50',
      cursorClass
    ]"
    :style="dotGridStyle"
    @contextmenu.prevent
    @pointerleave="onWorkspacePointerLeave"
  >
    <!-- Konva Infinite Stage -->
    <v-stage
      ref="stageRef"
      :config="stageConfig"
      @wheel="handleWheel"
      @mousedown="handlePointerDown"
      @mousemove="handlePointerMove"
      @mouseup="handlePointerUp"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
      @click="handleStageClick"
      @tap="handleStageClick"
    >
      <image-com/>
      <!-- Main World Layer (Transformed by viewport x, y, scale) -->
      <v-layer :config="worldLayerConfig">
        <template v-for="obj in renderObjects" :key="obj.id">
          <!-- 1. SHAPES WITH CAPTION (v-group rendering for tool and caption!) -->
          <v-group
            v-if="isBasicShape(obj)"
            :ref="(el: any) => setNodeRef(obj.id, el)"
            :config="{
              id: obj.id,
              x: obj.x,
              y: obj.y,
              width: obj.width,
              height: obj.height,
              rotation: obj.rotation || 0,
              opacity: obj.opacity ?? 1,
              draggable: canDragObject(obj.id)
            }"
            @dragstart="(e: any) => onObjectDragStart(e, obj)"
            @dragmove="(e: any) => onObjectDragMove(e, obj)"
            @dragend="(e: any) => onObjectDragEnd(e, obj)"
            @transformstart="() => onTransformStart(obj)"
            @transform="(e: any) => onShapeGroupTransform(e, obj)"
            @transformend="(e: any) => onShapeGroupTransformEnd(e, obj)"
            @mousedown="(e: any) => onObjectPointerDown(e, obj)"
            @touchstart="(e: any) => onObjectPointerDown(e, obj)"
            @mouseenter="() => (hoveredObjectId = obj.id)"
            @mouseleave="() => { if (hoveredObjectId === obj.id) hoveredObjectId = null }"
            @dblclick="(e: any) => openInlineEditor(e, obj, 'caption')"
            @dbltap="(e: any) => openInlineEditor(e, obj, 'caption')"
          >
            <!-- Rectangle -->
            <v-rect
              v-if="obj.type === 'rectangle'"
              :config="{
                x: 0,
                y: 0,
                width: obj.width,
                height: obj.height,
                fill: obj.fill,
                stroke: obj.stroke,
                strokeWidth: obj.strokeWidth,
                cornerRadius: obj.cornerRadius ?? 10,
                shadowEnabled: !store.isInteracting,
                shadowColor: 'rgba(15,23,42,0.12)',
                shadowBlur: 8,
                shadowOffsetY: 2
              }"
            />
            <!-- Ellipse -->
            <v-ellipse
              v-else-if="obj.type === 'ellipse'"
              :config="{
                x: obj.width / 2,
                y: obj.height / 2,
                radiusX: Math.max(4, obj.width / 2),
                radiusY: Math.max(4, obj.height / 2),
                fill: obj.fill,
                stroke: obj.stroke,
                strokeWidth: obj.strokeWidth,
                shadowEnabled: !store.isInteracting,
                shadowColor: 'rgba(15,23,42,0.12)',
                shadowBlur: 8,
                shadowOffsetY: 2
              }"
            />
            <!-- Diamond -->
            <v-line
              v-else-if="obj.type === 'diamond'"
              :config="{
                points: [
                  obj.width / 2, 0,
                  obj.width, obj.height / 2,
                  obj.width / 2, obj.height,
                  0, obj.height / 2
                ],
                closed: true,
                fill: obj.fill,
                stroke: obj.stroke,
                strokeWidth: obj.strokeWidth,
                lineJoin: 'round',
                shadowEnabled: !store.isInteracting,
                shadowColor: 'rgba(15,23,42,0.12)',
                shadowBlur: 8,
                shadowOffsetY: 2
              }"
            />
            <!-- Triangle -->
            <v-line
              v-else-if="obj.type === 'triangle'"
              :config="{
                points: [
                  obj.width / 2, 0,
                  obj.width, obj.height,
                  0, obj.height
                ],
                closed: true,
                fill: obj.fill,
                stroke: obj.stroke,
                strokeWidth: obj.strokeWidth,
                lineJoin: 'round',
                shadowEnabled: !store.isInteracting,
                shadowColor: 'rgba(15,23,42,0.12)',
                shadowBlur: 8,
                shadowOffsetY: 2
              }"
            />

            <!-- Caption inside v-group -->
            <v-text
              v-if="!isEditingField(obj.id, 'caption')"
              :config="{
                x: getCaptionPadding(obj).x,
                y: getCaptionPadding(obj).y,
                width: Math.max(20, obj.width - getCaptionPadding(obj).x * 2),
                height: Math.max(20, obj.height - getCaptionPadding(obj).y - 8),
                text: obj.caption || '',
                fontSize: obj.fontSize || 15,
                fontFamily: 'Inter, system-ui, sans-serif',
                fill: obj.textColor || (store.isDark ? '#f8fafc' : '#1e293b'),
                align: obj.align || 'center',
                verticalAlign: 'middle',
                wrap: 'word',
                listening: false
              }"
            />
          </v-group>

          <!-- 2. CARD TOOL (Rectangle with Header Title & Body Text inside v-group) -->
          <v-group
            v-else-if="obj.type === 'card'"
            :ref="(el: any) => setNodeRef(obj.id, el)"
            :config="{
              id: obj.id,
              x: obj.x,
              y: obj.y,
              width: obj.width,
              height: obj.height,
              rotation: obj.rotation || 0,
              opacity: obj.opacity ?? 1,
              draggable: canDragObject(obj.id)
            }"
            @dragstart="(e: any) => onObjectDragStart(e, obj)"
            @dragmove="(e: any) => onObjectDragMove(e, obj)"
            @dragend="(e: any) => onObjectDragEnd(e, obj)"
            @transformstart="() => onTransformStart(obj)"
            @transform="(e: any) => onCardTransform(e, obj)"
            @transformend="(e: any) => onCardTransformEnd(e, obj)"
            @mousedown="(e: any) => onObjectPointerDown(e, obj)"
            @touchstart="(e: any) => onObjectPointerDown(e, obj)"
            @mouseenter="() => (hoveredObjectId = obj.id)"
            @mouseleave="() => { if (hoveredObjectId === obj.id) hoveredObjectId = null }"
            @dblclick="(e: any) => onCardDblClick(e, obj)"
            @dbltap="(e: any) => onCardDblClick(e, obj)"
          >
            <!-- Card Base Background -->
            <v-rect
              :config="{
                x: 0,
                y: 0,
                width: obj.width,
                height: obj.height,
                fill: obj.fill || '#ffffff',
                stroke: obj.stroke || '#6366f1',
                strokeWidth: obj.strokeWidth ?? 2,
                cornerRadius: obj.cornerRadius ?? 12,
                shadowEnabled: !store.isInteracting,
                shadowColor: 'rgba(15,23,42,0.16)',
                shadowBlur: 14,
                shadowOffsetY: 4
              }"
            />
            <!-- Card Header Banner -->
            <v-rect
              :config="{
                x: 0,
                y: 0,
                width: obj.width,
                height: Math.min(42, Math.max(30, obj.height * 0.28)),
                fill: obj.headerFill || '#4f46e5',
                cornerRadius: [obj.cornerRadius ?? 12, obj.cornerRadius ?? 12, 0, 0],
                listening: false
              }"
            />
            <!-- Card Title -->
            <v-text
              v-if="!isEditingField(obj.id, 'card-title')"
              :config="{
                x: 12,
                y: 0,
                width: Math.max(24, obj.width - 24),
                height: Math.min(42, Math.max(30, obj.height * 0.28)),
                text: obj.title || 'Untitled Card',
                fontSize: (obj.fontSize || 13) + 1,
                fontStyle: 'bold',
                fontFamily: 'Inter, system-ui, sans-serif',
                fill: obj.titleColor || '#ffffff',
                align: 'left',
                verticalAlign: 'middle',
                ellipsis: true,
                wrap: 'none',
                listening: false
              }"
            />
            <!-- Card Body -->
            <v-text
              v-if="!isEditingField(obj.id, 'card-body')"
              :config="{
                x: 12,
                y: Math.min(42, Math.max(30, obj.height * 0.28)) + 10,
                width: Math.max(24, obj.width - 24),
                height: Math.max(20, obj.height - Math.min(42, Math.max(30, obj.height * 0.28)) - 18),
                text: obj.body || 'Double-click to edit card body...',
                fontSize: obj.fontSize || 13,
                lineHeight: 1.4,
                fontFamily: 'Inter, system-ui, sans-serif',
                fill: obj.bodyColor || '#1e293b',
                align: obj.align || 'left',
                verticalAlign: 'top',
                wrap: 'word',
                listening: false
              }"
            />
          </v-group>

          <!-- 2b. FRAME (titled container; interior is click-through so content inside stays editable) -->
          <v-group
            v-else-if="obj.type === 'frame'"
            :ref="(el: any) => setFrameNodeRef(obj.id, el)"
            :config="{
              id: obj.id,
              x: obj.x,
              y: obj.y,
              width: obj.width,
              height: obj.height,
              rotation: 0,
              opacity: obj.opacity ?? 1,
              draggable: canDragObject(obj.id)
            }"
            @dragstart="(e: any) => onObjectDragStart(e, obj)"
            @dragmove="(e: any) => onObjectDragMove(e, obj)"
            @dragend="(e: any) => onObjectDragEnd(e, obj)"
            @transformstart="() => onTransformStart(obj)"
            @transform="(e: any) => onFrameTransform(e, obj)"
            @transformend="(e: any) => onFrameTransformEnd(e, obj)"
            @mousedown="(e: any) => onObjectPointerDown(e, obj)"
            @touchstart="(e: any) => onObjectPointerDown(e, obj)"
            @dblclick="(e: any) => openInlineEditor(e, obj, 'frame-title')"
            @dbltap="(e: any) => openInlineEditor(e, obj, 'frame-title')"
          >
            <!-- Body fill (not listening: clicks and marquee pass through to the board) -->
            <v-rect
              :config="{
                name: 'frame-body',
                x: 0,
                y: 0,
                width: obj.width,
                height: obj.height,
                fill: obj.fill,
                cornerRadius: obj.cornerRadius ?? 6,
                listening: false
              }"
            />
            <!-- Border (hit area for select / drag) -->
            <v-rect
              :config="{
                x: 0,
                y: 0,
                width: obj.width,
                height: obj.height,
                fillEnabled: false,
                stroke: obj.stroke,
                strokeWidth: obj.strokeWidth,
                cornerRadius: obj.cornerRadius ?? 6,
                hitStrokeWidth: 16
              }"
            />
            <!-- Title above the frame, constant on-screen size -->
            <v-text
              v-if="!isEditingField(obj.id, 'frame-title')"
              :config="{
                x: 0,
                y: -frameTitle.offset,
                width: obj.width,
                height: frameTitle.height,
                text: obj.title || 'Frame',
                fontSize: frameTitle.size,
                fontStyle: '600',
                fontFamily: 'Inter, system-ui, sans-serif',
                fill: store.isDark ? '#cbd5e1' : '#475569',
                ellipsis: true,
                wrap: 'none',
                verticalAlign: 'middle'
              }"
            />
          </v-group>

          <!-- 3. LINE TOOL -->
          <v-line
            v-else-if="obj.type === 'line'"
            :ref="(el: any) => setNodeRef(obj.id, el)"
            :config="{
              id: obj.id,
              x: obj.x,
              y: obj.y,
              points: obj.points,
              rotation: obj.rotation || 0,
              stroke: obj.stroke,
              strokeWidth: obj.strokeWidth,
              opacity: obj.opacity ?? 1,
              lineCap: 'round',
              lineJoin: 'round',
              hitStrokeWidth: Math.max(16, (obj.strokeWidth || 2) + 12),
              draggable: canDragObject(obj.id)
            }"
            @dragstart="(e: any) => onObjectDragStart(e, obj)"
            @dragmove="(e: any) => onObjectDragMove(e, obj)"
            @dragend="(e: any) => onObjectDragEnd(e, obj)"
            @transformstart="() => onTransformStart(obj)"
            @transform="(e: any) => onPolyTransform(e, obj)"
            @transformend="(e: any) => onPolyTransformEnd(e, obj)"
            @mousedown="(e: any) => onObjectPointerDown(e, obj)"
            @touchstart="(e: any) => onObjectPointerDown(e, obj)"
          />

          <!-- 4. FREEHAND PEN & BRUSH -->
          <v-line
            v-else-if="obj.type === 'pen' || obj.type === 'brush'"
            :ref="(el: any) => setNodeRef(obj.id, el)"
            :config="{
              id: obj.id,
              x: obj.x,
              y: obj.y,
              points: obj.points,
              rotation: obj.rotation || 0,
              stroke: obj.stroke,
              strokeWidth: obj.strokeWidth,
              opacity: obj.opacity ?? (obj.type === 'brush' ? 0.45 : 1),
              tension: obj.tension ?? 0.4,
              lineCap: 'round',
              lineJoin: 'round',
              hitStrokeWidth: Math.max(16, (obj.strokeWidth || 3) + 10),
              draggable: canDragObject(obj.id)
            }"
            @dragstart="(e: any) => onObjectDragStart(e, obj)"
            @dragmove="(e: any) => onObjectDragMove(e, obj)"
            @dragend="(e: any) => onObjectDragEnd(e, obj)"
            @transformstart="() => onTransformStart(obj)"
            @transform="(e: any) => onPolyTransform(e, obj)"
            @transformend="(e: any) => onPolyTransformEnd(e, obj)"
            @mousedown="(e: any) => onObjectPointerDown(e, obj)"
            @touchstart="(e: any) => onObjectPointerDown(e, obj)"
          />

          <!-- 5. TEXT TOOL -->
          <v-text
            v-else-if="obj.type === 'text'"
            :ref="(el: any) => setNodeRef(obj.id, el)"
            :config="{
              id: obj.id,
              x: obj.x,
              y: obj.y,
              width: Math.max(40, obj.width),
              rotation: obj.rotation || 0,
              text: isEditingField(obj.id, 'text') ? '' : (obj.text || 'Text'),
              fontSize: obj.fontSize || 20,
              fontFamily: obj.fontFamily || 'Inter, system-ui, sans-serif',
              fill: obj.fill || (store.isDark ? '#f8fafc' : '#0f172a'),
              align: obj.align || 'left',
              opacity: obj.opacity ?? 1,
              draggable: canDragObject(obj.id)
            }"
            @dragstart="(e: any) => onObjectDragStart(e, obj)"
            @dragmove="(e: any) => onObjectDragMove(e, obj)"
            @dragend="(e: any) => onObjectDragEnd(e, obj)"
            @transformstart="() => onTransformStart(obj)"
            @transform="(e: any) => onTextTransform(e, obj)"
            @transformend="(e: any) => onTextTransformEnd(e, obj)"
            @mousedown="(e: any) => onObjectPointerDown(e, obj)"
            @touchstart="(e: any) => onObjectPointerDown(e, obj)"
            @mouseenter="() => (hoveredObjectId = obj.id)"
            @mouseleave="() => { if (hoveredObjectId === obj.id) hoveredObjectId = null }"
            @dblclick="(e: any) => openInlineEditor(e, obj, 'text')"
            @dbltap="(e: any) => openInlineEditor(e, obj, 'text')"
          />

          <!-- 6. SMART CONNECTOR TOOL -->
          <v-arrow
            v-else-if="obj.type === 'connector'"
            :ref="(el: any) => setNodeRef(obj.id, el)"
            :config="{
              id: obj.id,
              points: getConnectorPoints(obj, store.objectsMap),
              stroke: obj.stroke || '#6366f1',
              fill: obj.stroke || '#6366f1',
              strokeWidth: obj.strokeWidth || 2.5,
              opacity: obj.opacity ?? 0.5,
              pointerAtBeginning: Boolean(obj.pointerAtBeginning),
              pointerAtEnding: Boolean(obj.pointerAtEnding),
              pointerLength: 11,
              pointerWidth: 10,
              dash: obj.dashed ? [8, 6] : [],
              lineCap: 'round',
              lineJoin: 'round',
              hitStrokeWidth: 20,
              draggable: false
            }"
            @mousedown="(e: any) => onObjectPointerDown(e, obj)"
            @touchstart="(e: any) => onObjectPointerDown(e, obj)"
          />
        </template>

        <!-- Smart Connector Anchor Ports Overlay (shown when Connector tool active or dragging connector) -->
        <template v-if="showConnectorPorts && !store.readOnly">
          <template v-for="target in connectableTargets" :key="'ports_' + target.id">
            <v-circle
              v-for="side in ANCHOR_SIDES"
              :key="target.id + '_' + side"
              :config="{
                x: getObjectAnchors(target)[side].x,
                y: getObjectAnchors(target)[side].y,
                radius: isSnapHovered(target.id, side) ? 8 / store.viewport.scale : 5.5 / store.viewport.scale,
                fill: isSnapHovered(target.id, side) ? '#4f46e5' : '#ffffff',
                stroke: '#4f46e5',
                strokeWidth: 2 / store.viewport.scale,
                listening: true
              }"
              @mousedown="(e: any) => onAnchorPortDown(e, target, side)"
              @touchstart="(e: any) => onAnchorPortDown(e, target, side)"
            />
          </template>
        </template>

        <!-- Selected Smart Connector Endpoint Handles (when a single connector is selected) -->
        <template v-if="selectedSingleConnector && !store.readOnly">
          <v-circle
            :config="{
              x: selectedConnectorEndpoints.start.x,
              y: selectedConnectorEndpoints.start.y,
              radius: 6.5 / store.viewport.scale,
              fill: '#ffffff',
              stroke: '#4f46e5',
              strokeWidth: 2.5 / store.viewport.scale,
              draggable: true
            }"
            @dragstart="() => store.beginHistoryTransaction([selectedSingleConnector!.id])"
            @dragmove="(e: any) => onConnectorHandleDrag(e, selectedSingleConnector!, 'start')"
            @dragend="() => onConnectorHandleDragEnd(selectedSingleConnector!)"
          />
          <v-circle
            :config="{
              x: selectedConnectorEndpoints.end.x,
              y: selectedConnectorEndpoints.end.y,
              radius: 6.5 / store.viewport.scale,
              fill: '#4f46e5',
              stroke: '#ffffff',
              strokeWidth: 2 / store.viewport.scale,
              draggable: true
            }"
            @dragstart="() => store.beginHistoryTransaction([selectedSingleConnector!.id])"
            @dragmove="(e: any) => onConnectorHandleDrag(e, selectedSingleConnector!, 'end')"
            @dragend="() => onConnectorHandleDragEnd(selectedSingleConnector!)"
          />
        </template>

        <!-- Marquee Multi-Select Box -->
        <v-rect
          v-if="marqueeBox"
          :config="{
            x: marqueeBox.x,
            y: marqueeBox.y,
            width: marqueeBox.width,
            height: marqueeBox.height,
            fill: 'rgba(99, 102, 241, 0.12)',
            stroke: '#6366f1',
            strokeWidth: 1.5 / store.viewport.scale,
            dash: [5 / store.viewport.scale, 4 / store.viewport.scale],
            listening: false
          }"
        />

        <!-- Konva Transformer for resize + rotate + multi-select -->
        <v-transformer
          v-if="!store.readOnly"
          ref="transformerRef"
          :config="transformerConfig"
          @dragstart="onTransformerDragStart"
          @dragmove="onTransformerDragMove"
          @dragend="onTransformerDragEnd"
        />

        <!-- Remote Live Cursors (BroadcastChannel Collaborators) -->
        <v-group
          v-for="cursor in Object.values(store.remoteCursors)"
          :key="'cursor_' + cursor.userId"
          :config="{
            x: cursor.x,
            y: cursor.y,
            scaleX: 1 / store.viewport.scale,
            scaleY: 1 / store.viewport.scale,
            listening: false
          }"
        >
          <!-- Crisp SVG-like cursor pointer -->
          <v-line
            :config="{
              points: [0, 0, 0, 17, 4.5, 13, 8.5, 20, 11, 18.5, 7, 11.5, 13, 11.5],
              closed: true,
              fill: cursor.color,
              stroke: '#ffffff',
              strokeWidth: 1.5,
              shadowColor: 'rgba(0,0,0,0.25)',
              shadowBlur: 4
            }"
          />
          <!-- User Name Pill -->
          <v-rect
            :config="{
              x: 12,
              y: 14,
              width: Math.max(58, cursor.name.length * 7.2 + 16),
              height: 22,
              fill: cursor.color,
              cornerRadius: 6,
              shadowColor: 'rgba(0,0,0,0.2)',
              shadowBlur: 4
            }"
          />
          <v-text
            :config="{
              x: 18,
              y: 19,
              text: cursor.name,
              fontSize: 11.5,
              fontStyle: 'bold',
              fontFamily: 'Inter, system-ui, sans-serif',
              fill: '#ffffff'
            }"
          />
        </v-group>
      </v-layer>
    </v-stage>

    <!-- Screen-space FX overlay: laser trails + eraser effects -->
    <FxOverlay />

    <!-- Inline HTML Textarea Overlay for editing Shape Caption, Card Title/Body, or Text -->
    <div
      v-if="inlineEditor"
      class="fixed z-50 pointer-events-auto"
      :style="inlineEditor.style"
    >
      <textarea
        ref="inlineTextareaRef"
        v-model="inlineEditor.value"
        class="w-full h-full resize-none rounded-md outline-none ring-2 ring-indigo-500 shadow-lg p-1.5 transition"
        :style="inlineEditor.inputStyle"
        @input="onInlineEditorInput"
        @keydown="onInlineEditorKeydown"
        @blur="() => commitInlineEditor(false)"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useWhiteboardStore } from '../stores/whiteboard'
import FxOverlay from './FxOverlay.vue'
import { fx } from '../utils/effects'
import type {
  AnchorSide,
  BoardObject,
  CardObject,
  ConnectorObject,
  FrameObject,
  FreehandObject,
  LineObject,
  ShapeObject,
  TextObject
} from '../types/whiteboard'
import {
  boxesIntersect,
  findNearestAnchor,
  frameOutlineHit,
  frameTitleMetrics,
  getConnectorPoints,
  getFrameDescendants,
  getObjectAnchors,
  getObjectWorldBounds,
  isConnectableObject,
  layerObjects,
  uid
} from '../utils/geometry'
import ImageCom from "@/room/wb/components/imageCom.vue";
import {useSimpleWbStore} from "@/room/wb/simpleWbStore.ts";

const store = useWhiteboardStore()

const containerRef = ref<HTMLElement | null>(null)
const stageRef = ref<any>(null)
const transformerRef = ref<any>(null)
const inlineTextareaRef = ref<HTMLTextAreaElement | null>(null)

const nodeRefs = new Map<string, any>()
function setNodeRef(id: string, el: any) {
  if (el) {
    nodeRefs.set(id, el.getNode ? el.getNode() : el)
  } else {
    nodeRefs.delete(id)
  }
}

// Frames render first (behind everything), outer frames before nested ones
const renderObjects = computed(() => layerObjects(store.sortedObjects))
const frameTitle = computed(() => frameTitleMetrics(store.viewport.scale))

// A frame's selection box / transformer must wrap the frame body only, not the title above it
function setFrameNodeRef(id: string, el: any) {
  setNodeRef(id, el)
  const node = el ? (el.getNode ? el.getNode() : el) : null
  if (node && !node.__frameClientRect) {
    node.__frameClientRect = true
    const original = node.getClientRect.bind(node)
    node.getClientRect = (cfg?: any) => {
      const body = node.findOne('.frame-body')
      return body ? body.getClientRect(cfg) : original(cfg)
    }
  }
}

const ANCHOR_SIDES: AnchorSide[] = ['top', 'right', 'bottom', 'left']
const hoveredObjectId = ref<string | null>(null)
const snapTarget = ref<{ objectId: string; side: AnchorSide; point: { x: number; y: number } } | null>(null)

// Interaction state
const isSpacePressed = ref(false)
const isPanning = ref(false)
let panStartScreen = { x: 0, y: 0 }
let panStartViewport = { x: 0, y: 0 }

let creatingId: string | null = null
let createStartWorld = { x: 0, y: 0 }
let isErasing = false
let isLasering = false
let erasedInStroke = new Set<string>()

const marqueeBox = ref<{ x: number; y: number; width: number; height: number } | null>(null)
let marqueeStartWorld: { x: number; y: number } | null = null

// Multi-touch Pinch-to-Zoom & Two-Finger Pan state
let lastPinchDist = 0
let lastPinchCenter: { x: number; y: number } | null = null
let isMultiTouchGesture = false

// Dragging state for single & multi-selection movement
let isMultiDragSession = false
let dragSyncRafId: number | null = null
let dragHasDependentConnectors = false
let dragInitialConnectors = new Map<
  string,
  { startPoint: { x: number; y: number }; endPoint: { x: number; y: number } }
>()
let dragFirstRefStart: { id: string; x: number; y: number } | null = null
// Objects that travel with a dragged frame (frame contents) without being selected themselves
let dragExtraIds: string[] = []
let dragExtraStart = new Map<string, { x: number; y: number }>()
function dragMoveIds(): string[] {
  return dragExtraIds.length > 0 ? [...store.selectedIds, ...dragExtraIds] : store.selectedIds
}

// Inline Editor Overlay State
interface InlineEditorData {
  objectId: string
  field: 'caption' | 'text' | 'card-title' | 'card-body' | 'frame-title'
  value: string
  openedAt: number
  style: Record<string, string>
  inputStyle: Record<string, string>
}
const inlineEditor = ref<InlineEditorData | null>(null)

// Stage & Layer Configs
const stageConfig = computed(() => ({
  width: store.stageSize.width,
  height: store.stageSize.height
}))

const worldLayerConfig = computed(() => ({
  x: store.viewport.x,
  y: store.viewport.y,
  scaleX: store.viewport.scale,
  scaleY: store.viewport.scale
}))

const transformerConfig = computed(() => ({
  rotateEnabled: !store.selectedObjects.some((o) => o.type === 'frame'),
  keepRatio: false,
  anchorSize: 9,
  anchorCornerRadius: 3,
  borderStroke: '#4f46e5',
  anchorStroke: '#4f46e5',
  anchorFill: '#ffffff',
  padding: 4,
  ignoreStroke: true,
  boundBoxFunc: (oldBox: any, newBox: any) => {
    if (Math.abs(newBox.width) < 20 || Math.abs(newBox.height) < 20) {
      return oldBox
    }
    return newBox
  }
}))

// Dynamic CSS Dot Grid synchronized with viewport pan & zoom
const dotGridStyle = computed(() => {
  const baseStep = 24
  let step = baseStep * store.viewport.scale
  // Subdivide or coarsen smoothly at extreme zoom levels
  while (step < 12) step *= 2
  while (step > 64) step /= 2

  const dotColor = store.isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(100, 116, 139, 0.12)'
  const dotRadius = Math.max(1, Math.min(2, 1.35 * Math.sqrt(store.viewport.scale)))
  const bgPosX = ((store.viewport.x % step) + step) % step
  const bgPosY = ((store.viewport.y % step) + step) % step

  return {
    backgroundImage: `radial-gradient(circle, ${dotColor} ${dotRadius}px, transparent ${dotRadius + 0.5}px)`,
    backgroundSize: `${step}px ${step}px`,
    backgroundPosition: `${bgPosX}px ${bgPosY}px`
  }
})

const cursorClass = computed(() => {
  if (isPanning.value) return 'cursor-grabbing'
  if (isSpacePressed.value || store.activeTool === 'hand' || store.readOnly) return 'cursor-grab'
  if (store.activeTool === 'select') return 'cursor-default'
  if (store.activeTool === 'text') return 'cursor-text'
  if (store.activeTool === 'eraser' || store.activeTool === 'laser') return 'cursor-none'
  return 'cursor-crosshair'
})

const connectableTargets = computed(() =>
  store.sortedObjects.filter((o) => isConnectableObject(o))
)

const showConnectorPorts = computed(() => {
  return (
    store.activeTool === 'connector' ||
    Boolean(selectedSingleConnector.value) ||
    Boolean(snapTarget.value)
  )
})

const selectedSingleConnector = computed<ConnectorObject | null>(() => {
  if (store.selectedObjects.length === 1 && store.selectedObjects[0].type === 'connector') {
    return store.selectedObjects[0] as ConnectorObject
  }
  return null
})

const selectedConnectorEndpoints = computed(() => {
  const conn = selectedSingleConnector.value
  if (!conn) {
    return { start: { x: 0, y: 0 }, end: { x: 0, y: 0 } }
  }
  const pts = getConnectorPoints(conn, store.objectsMap)
  return {
    start: { x: pts[0] ?? 0, y: pts[1] ?? 0 },
    end: { x: pts[pts.length - 2] ?? 0, y: pts[pts.length - 1] ?? 0 }
  }
})

function isSnapHovered(objId: string, side: AnchorSide): boolean {
  return snapTarget.value?.objectId === objId && snapTarget.value?.side === side
}

function isBasicShape(obj: BoardObject): obj is ShapeObject {
  return (
    obj.type === 'rectangle' ||
    obj.type === 'ellipse' ||
    obj.type === 'diamond' ||
    obj.type === 'triangle'
  )
}

function getCaptionPadding(obj: ShapeObject) {
  if (obj.type === 'triangle') {
    return { x: obj.width * 0.2, y: obj.height * 0.36 }
  }
  if (obj.type === 'diamond') {
    return { x: obj.width * 0.2, y: obj.height * 0.22 }
  }
  if (obj.type === 'ellipse') {
    return { x: obj.width * 0.14, y: obj.height * 0.16 }
  }
  return { x: 10, y: 8 }
}

function isEditingField(objectId: string, field: InlineEditorData['field']) {
  return inlineEditor.value?.objectId === objectId && inlineEditor.value?.field === field
}

function canDragObject(id: string): boolean {
  if (store.readOnly) return false
  if (isSpacePressed.value || store.activeTool !== 'select') return false
  if (inlineEditor.value) return false
  return store.selectedIds.includes(id) || true
}

// Convert screen coordinates (relative to stage container) -> infinite world coordinates
function screenToWorld(sx: number, sy: number) {
  return {
    x: (sx - store.viewport.x) / store.viewport.scale,
    y: (sy - store.viewport.y) / store.viewport.scale
  }
}

function getStagePointerScreen(): { x: number; y: number } | null {
  const stage = stageRef.value?.getNode?.()
  if (!stage) return null
  return stage.getPointerPosition()
}

function broadcastCurrentStageCursor() {
  const ptr = getStagePointerScreen()
  if (!ptr) return
  const worldPt = screenToWorld(ptr.x, ptr.y)
  store.broadcastCursor(worldPt.x, worldPt.y)
}

function handleGlobalPointerMove(ev: PointerEvent) {
  const container = containerRef.value
  if (!container) return
  const rect = container.getBoundingClientRect()
  const sx = ev.clientX - rect.left
  const sy = ev.clientY - rect.top
  if (sx < 0 || sy < 0 || sx > rect.width || sy > rect.height) return
  const worldPt = screenToWorld(sx, sy)
  store.setPointerWorld(worldPt.x, worldPt.y)
  store.broadcastCursor(worldPt.x, worldPt.y)
}

// ============================================================================
// Clipboard (native copy / cut / paste events: no permission prompts needed)
// ============================================================================
function isTypingTarget(): boolean {
  if (inlineEditor.value) return true
  const el = document.activeElement as HTMLElement | null
  const tag = (el?.tagName || '').toLowerCase()
  return tag === 'input' || tag === 'textarea' || Boolean(el?.isContentEditable)
}

function hasTextSelectionOutsideBoard(): boolean {
  const sel = window.getSelection?.()
  return Boolean(sel && !sel.isCollapsed && sel.toString().length > 0)
}

function handleCopyEvent(e: ClipboardEvent) {
  if (isTypingTarget() || hasTextSelectionOutsideBoard()) return
  if (store.selectedIds.length === 0 || !e.clipboardData) return
  const text = store.prepareCopy()
  if (!text) return
  e.clipboardData.setData('text/plain', text)
  e.preventDefault()
  const n = store.selectedIds.length
  store.notify({ title: 'Copied', description: `${n} object${n === 1 ? '' : 's'} copied to clipboard.`, color: 'success' })
}

function handleCutEvent(e: ClipboardEvent) {
  if (isTypingTarget() || hasTextSelectionOutsideBoard()) return
  if (store.selectedIds.length === 0 || !e.clipboardData) return
  if (store.readOnly) {
    handleCopyEvent(e) // view mode: behave like copy
    return
  }
  const n = store.selectedIds.length
  const text = store.cutSelected()
  if (!text) return
  e.clipboardData.setData('text/plain', text)
  e.preventDefault()
  store.notify({ title: 'Cut', description: `${n} object${n === 1 ? '' : 's'} moved to clipboard.`, color: 'success' })
}

function handlePasteEvent(e: ClipboardEvent) {
  if (isTypingTarget()) return
  const dt = e.clipboardData
  if (!dt) return
  e.preventDefault()
  const text = dt.getData('text/plain') || ''
  const hasImage = Array.from(dt.items || []).some((it) => it.kind === 'file' && it.type.startsWith('image/'))
  store.pasteText(text, { hasImage })
}

// Sync Konva Transformer nodes & force bounding box recalculation when remote updates arrive
function syncTransformerNodes() {
  const tr = transformerRef.value?.getNode?.()
  if (!tr) return
  if (store.readOnly || inlineEditor.value) {
    tr.nodes([])
    return
  }
  const nodes = store.selectedIds
    .map((id) => {
      const obj = store.objectsMap.get(id)
      if (!obj || obj.type === 'connector') return null
      return nodeRefs.get(id) || null
    })
    .filter(Boolean)
  tr.nodes(nodes)
  if (nodes.length > 0 && typeof tr.forceUpdate === 'function' && !tr.isDragging() && !tr.isTransforming()) {
    tr.forceUpdate()
  }
  tr.getLayer()?.batchDraw()
}

watch(
  () => [store.selectedIds, store.objects, store.readOnly, inlineEditor.value],
  () => {
    // Skip re-binding transformer nodes on every local drag/transform frame!
    if (store.isInteracting) return
    nextTick(syncTransformerNodes)
  },
  { deep: false }
)

// Find nearest connectable anchor within magnetic snap threshold
function findSnapAnchorAtWorld(worldPt: { x: number; y: number }, excludeObjectId?: string) {
  const threshold = 28 / store.viewport.scale
  let best: { objectId: string; side: AnchorSide; point: { x: number; y: number }; dist: number } | null = null

  for (const target of connectableTargets.value) {
    if (target.id === excludeObjectId) continue
    const nearest = findNearestAnchor(target, worldPt)
    if (nearest.distance <= threshold && (!best || nearest.distance < best.dist)) {
      best = {
        objectId: target.id,
        side: nearest.side,
        point: nearest.point,
        dist: nearest.distance
      }
    }
  }

  // Also allow snapping inside the body of a shape to its nearest edge anchor
  if (!best) {
    for (let i = connectableTargets.value.length - 1; i >= 0; i--) {
      const target = connectableTargets.value[i]
      if (target.id === excludeObjectId) continue
      const b = getObjectWorldBounds(target)
      if (
        worldPt.x >= b.x &&
        worldPt.x <= b.x + b.width &&
        worldPt.y >= b.y &&
        worldPt.y <= b.y + b.height
      ) {
        const nearest = findNearestAnchor(target, worldPt)
        return {
          objectId: target.id,
          side: nearest.side,
          point: nearest.point
        }
      }
    }
  }

  return best ? { objectId: best.objectId, side: best.side, point: best.point } : null
}

// ============================================================================
// Mouse & Pointer Events
// ============================================================================

function handleWheel(e: any) {
  e.evt.preventDefault()
  const stage = stageRef.value?.getNode?.()
  if (!stage) return
  const pointer = stage.getPointerPosition()
  if (!pointer) return

  // Trackpad pinch or Ctrl/Meta + wheel => zoom; Shift + wheel or two-finger scroll => pan or zoom
  if (e.evt.ctrlKey || e.evt.metaKey || Math.abs(e.evt.deltaX) === 0) {
    const scaleBy = 1.07
    const direction = e.evt.deltaY < 0 ? 1 : -1
    const factor = direction > 0 ? scaleBy : 1 / scaleBy
    store.zoomBy(factor, pointer)
  } else {
    store.setViewport({
      x: store.viewport.x - e.evt.deltaX,
      y: store.viewport.y - e.evt.deltaY,
      scale: store.viewport.scale
    })
  }
}

function onAnchorPortDown(e: any, target: BoardObject, side: AnchorSide) {
  if (store.readOnly) return
  e.cancelBubble = true
  if (inlineEditor.value) commitInlineEditor()

  store.setTool('connector')
  const anchorPt = getObjectAnchors(target)[side]
  const id = uid('conn')
  const conn: ConnectorObject = {
    id,
    type: 'connector',
    x: 0,
    y: 0,
    width: 20,
    height: 20,
    rotation: 0,
    fill: store.defaultStyle.stroke,
    stroke: store.defaultStyle.stroke,
    strokeWidth: Math.max(2, store.defaultStyle.strokeWidth),
    opacity: 0.5, // Default 50% opacity for Smart Connector!
    fromId: target.id,
    toId: null,
    fromAnchor: side,
    toAnchor: 'left',
    startPoint: { ...anchorPt },
    endPoint: { ...anchorPt },
    pointerAtBeginning: false,
    pointerAtEnding: true,
    dashed: false,
    curved: true,
    zIndex: store.getNextZIndex(),
    createdBy: store.currentUser.id,
    updatedAt: Date.now()
  }
  creatingId = id
  createStartWorld = { ...anchorPt }
  store.addObject(conn, false)
  store.beginHistoryTransaction([id])
  // Override before snapshot to null since it's newly created
  store.selectedIds = [id]
}

function onObjectPointerDown(e: any, obj: BoardObject) {
  const evt = e.evt as MouseEvent | TouchEvent
  const isMiddleClick = 'button' in evt && evt.button === 1

  if (isMiddleClick || isSpacePressed.value || store.activeTool === 'hand') {
    return // Let stage handle panning
  }

  if (store.readOnly) return

  // Eraser tool: delete touched object immediately
  if (store.activeTool === 'eraser') {
    e.cancelBubble = true
    isErasing = true
    erasedInStroke = new Set([obj.id])
    const ptrO = getStagePointerScreen()
    if (ptrO) {
      fx.setPointer(ptrO.x, ptrO.y)
      fx.setPressed(true)
      const wp = screenToWorld(ptrO.x, ptrO.y)
      fx.addRipple(wp.x, wp.y, store.isDark ? '#fda4af' : '#e11d48')
    }
    eraseWithEffect([obj.id])
    return
  }

  // Smart Connector tool: start connector from clicked connectable object
  if (store.activeTool === 'connector' && isConnectableObject(obj)) {
    e.cancelBubble = true
    const ptr = getStagePointerScreen()
    const worldPt = ptr ? screenToWorld(ptr.x, ptr.y) : { x: obj.x + obj.width / 2, y: obj.y + obj.height / 2 }
    const nearest = findNearestAnchor(obj, worldPt)
    onAnchorPortDown(e, obj, nearest.side)
    return
  }

  if (store.activeTool === 'select') {
    e.cancelBubble = true
    if (inlineEditor.value && inlineEditor.value.objectId !== obj.id) {
      commitInlineEditor()
    }
    const shift = Boolean((evt as MouseEvent).shiftKey || (evt as MouseEvent).metaKey)
    if (shift) {
      if (store.selectedIds.includes(obj.id)) {
        store.selectedIds = store.selectedIds.filter((id) => id !== obj.id)
      } else {
        store.selectedIds = [...store.selectedIds, obj.id]
      }
    } else if (!store.selectedIds.includes(obj.id)) {
      store.selectedIds = [obj.id]
    }
  }
}

function handlePointerDown(e: any) {
  if (isMultiTouchGesture) return
  const stage = stageRef.value?.getNode?.()
  if (!stage) return

  const ptr = stage.getPointerPosition()
  if (!ptr) return

  const evt = e.evt as MouseEvent
  const isMiddleButton = evt && evt.button === 1

  if (inlineEditor.value) {
    commitInlineEditor()
  }

  // 1. Hand Panning (Hand tool, ReadOnly view mode, Spacebar, or Middle mouse button)
  if (
    isMiddleButton ||
    isSpacePressed.value ||
    store.activeTool === 'hand' ||
    store.readOnly
  ) {
    isPanning.value = true
    panStartScreen = { x: ptr.x, y: ptr.y }
    panStartViewport = { x: store.viewport.x, y: store.viewport.y }
    return
  }

  const worldPt = screenToWorld(ptr.x, ptr.y)
  store.broadcastCursor(worldPt.x, worldPt.y)

  const clickedEmptyStage = e.target === stage

  // 2. Select Tool on Empty Stage -> Start Marquee Multi-Selection
  if (store.activeTool === 'select') {
    if (clickedEmptyStage) {
      if (!evt?.shiftKey) {
        store.selectedIds = []
      }
      marqueeStartWorld = { ...worldPt }
      marqueeBox.value = { x: worldPt.x, y: worldPt.y, width: 0, height: 0 }
    }
    return
  }

  // 3. Eraser Tool drag across canvas
  if (store.activeTool === 'eraser') {
    isErasing = true
    erasedInStroke = new Set()
    fx.setPointer(ptr.x, ptr.y)
    fx.setPressed(true)
    fx.addRipple(worldPt.x, worldPt.y, store.isDark ? '#fda4af' : '#e11d48')
    fx.addSweep(worldPt.x, worldPt.y)
    eraseAtWorldPoint(worldPt)
    return
  }

  // 3b. Laser Pointer: ephemeral glowing trail that fades away on its own (nothing is stored)
  if (store.activeTool === 'laser') {
    isLasering = true
    fx.setPointer(ptr.x, ptr.y)
    pushLaserPoint(worldPt.x, worldPt.y)
    return
  }

  // 4. Text Tool: click once to place text object and immediately open inline text editor!
  if (store.activeTool === 'text') {
    if (e?.evt?.preventDefault) {
      e.evt.preventDefault()
    }
    const id = uid('text')
    const defaultTextFill = 'green'
    /*  store.defaultStyle.fill && store.defaultStyle.fill !== 'transparent' && store.defaultStyle.fill !== '#e0e7ff'
        ? store.defaultStyle.fill
        : isDarkMode
          ? '#f8fafc'
          : '#0f172a'*/
    const textObj: TextObject = {
      id,
      type: 'text',
      x: worldPt.x,
      y: worldPt.y - 12,
      width: 220,
      height: 40,
      rotation: 0,
      fill: defaultTextFill,
      stroke: 'blue',
      strokeWidth: 0,
      opacity: store.defaultStyle.opacity ?? 1,
      text: 'Text',
      fontSize: store.defaultStyle.fontSize || 20,
      fontFamily: 'Inter, system-ui, sans-serif',
      align: store.defaultStyle.align || 'left',
      zIndex: store.getNextZIndex(),
      createdBy: store.currentUser.id,
      updatedAt: Date.now()
    }
    store.addObject(textObj, true)
    store.setTool('select')
    store.selectedIds = [id]
    nextTick(() => {
      openInlineEditor(null, textObj, 'text', true)
    })
    return
  }

  // 5. Creation Tools (Rectangle, Ellipse, Diamond, Triangle, Line, Card, Smart Connector, Pen, Brush)
  createStartWorld = { ...worldPt }
  const tool = store.activeTool

  if (
    tool === 'rectangle' ||
    tool === 'ellipse' ||
    tool === 'diamond' ||
    tool === 'triangle'
  ) {
    const id = uid(tool)
    const shape: ShapeObject = {
      id,
      type: tool,
      x: worldPt.x,
      y: worldPt.y,
      width: 4,
      height: 4,
      rotation: 0,
      fill: store.defaultStyle.fill,
      stroke: store.defaultStyle.stroke,
      strokeWidth: store.defaultStyle.strokeWidth,
      opacity: store.defaultStyle.opacity,
      caption: '',
      fontSize: store.defaultStyle.fontSize || 15,
      textColor: 'green',
      align: store.defaultStyle.align || 'center',
      cornerRadius: tool === 'rectangle' ? 10 : 0,
      zIndex: store.getNextZIndex(),
      createdBy: store.currentUser.id,
      updatedAt: Date.now()
    }
    creatingId = id
    store.objects.push(shape)
    return
  }

  if (tool === 'frame') {
    const frame = store.makeFrame(worldPt.x, worldPt.y, 4, 4)
    creatingId = frame.id
    store.objects.push(frame)
    return
  }

  if (tool === 'card') {
    const id = uid('card')
    const card: CardObject = {
      id,
      type: 'card',
      x: worldPt.x,
      y: worldPt.y,
      width: 10,
      height: 10,
      rotation: 0,
      fill: store.defaultStyle.fill === '#e0e7ff' ? '#ffffff' : store.defaultStyle.fill,
      headerFill: store.defaultStyle.headerFill || store.defaultStyle.stroke || '#4f46e5',
      stroke: store.defaultStyle.stroke || '#4f46e5',
      strokeWidth: store.defaultStyle.strokeWidth || 2,
      opacity: store.defaultStyle.opacity ?? 1,
      title: 'Card Title',
      body: 'Double-click here to write notes or tasks...',
      titleColor: '#ffffff',
      bodyColor: '#1e293b',
      fontSize: store.defaultStyle.fontSize || 13,
      align: store.defaultStyle.align === 'center' ? 'left' : (store.defaultStyle.align || 'left'),
      cornerRadius: 12,
      zIndex: store.getNextZIndex(),
      createdBy: store.currentUser.id,
      updatedAt: Date.now()
    }
    creatingId = id
    store.objects.push(card)
    return
  }

  if (tool === 'line') {
    const id = uid('line')
    const line: LineObject = {
      id,
      type: 'line',
      x: worldPt.x,
      y: worldPt.y,
      width: 1,
      height: 1,
      rotation: 0,
      fill: store.defaultStyle.stroke,
      stroke: store.defaultStyle.stroke,
      strokeWidth: store.defaultStyle.strokeWidth || 2,
      opacity: store.defaultStyle.opacity,
      points: [0, 0, 1, 1],
      zIndex: store.getNextZIndex(),
      createdBy: store.currentUser.id,
      updatedAt: Date.now()
    }
    creatingId = id
    store.objects.push(line)
    return
  }

  if (tool === 'connector') {
    const snap = findSnapAnchorAtWorld(worldPt)
    const id = uid('conn')
    const conn: ConnectorObject = {
      id,
      type: 'connector',
      x: 0,
      y: 0,
      width: 10,
      height: 10,
      rotation: 0,
      fill: store.defaultStyle.stroke,
      stroke: store.defaultStyle.stroke,
      strokeWidth: store.defaultStyle.strokeWidth || 2,
      opacity: store.defaultStyle.connectorOpacity ?? 0.5, // Default 50% opacity!
      fromId: snap ? snap.objectId : null,
      toId: null,
      fromAnchor: snap ? snap.side : 'right',
      toAnchor: 'left',
      startPoint: snap ? { ...snap.point } : { ...worldPt },
      endPoint: { ...worldPt },
      pointerAtBeginning: Boolean(store.defaultStyle.pointerAtBeginning),
      pointerAtEnding: Boolean(store.defaultStyle.pointerAtEnding),
      dashed: Boolean(store.defaultStyle.dashed),
      curved: Boolean(store.defaultStyle.curved),
      zIndex: store.getNextZIndex(),
      createdBy: store.currentUser.id,
      updatedAt: Date.now()
    }
    creatingId = id
    store.objects.push(conn)
    return
  }

  if (tool === 'pen' || tool === 'brush') {
    const id = uid(tool)
    const freehand: FreehandObject = {
      id,
      type: tool,
      x: worldPt.x,
      y: worldPt.y,
      width: 2,
      height: 2,
      rotation: 0,
      fill: 'blue',
      stroke: store.defaultStyle.stroke,
      strokeWidth: tool === 'brush' ? Math.max(1, store.defaultStyle.brushWidth) : Math.max(1, store.defaultStyle.strokeWidth),
      opacity: tool === 'brush' ? 0.45 : store.defaultStyle.opacity,
      points: [0, 0, 0.5, 0.5],
      tension: 0.45,
      zIndex: store.getNextZIndex(),
      createdBy: store.currentUser.id,
      updatedAt: Date.now()
    }
    creatingId = id
    store.objects.push(freehand)
  }
}

function handlePointerMove(e: any) {
  if (isMultiTouchGesture) return
  const ptr = getStagePointerScreen()
  if (!ptr) return

  if (isPanning.value) {
    const dx = ptr.x - panStartScreen.x
    const dy = ptr.y - panStartScreen.y
    store.setViewport({
      x: panStartViewport.x + dx,
      y: panStartViewport.y + dy,
      scale: store.viewport.scale
    })
    return
  }

  const worldPt = screenToWorld(ptr.x, ptr.y)
  store.setPointerWorld(worldPt.x, worldPt.y)
  store.broadcastCursor(worldPt.x, worldPt.y)

  // Tool cursors + laser trail
  if (store.activeTool === 'eraser' || store.activeTool === 'laser') {
    fx.setPointer(ptr.x, ptr.y)
  }
  if (isLasering && store.activeTool === 'laser') {
    pushLaserPoint(worldPt.x, worldPt.y)
    return
  }

  // Highlight magnetic anchor when hovering with connector tool
  if (store.activeTool === 'connector' && !creatingId) {
    snapTarget.value = findSnapAnchorAtWorld(worldPt)
  }

  if (isErasing && store.activeTool === 'eraser') {
    fx.addSweep(worldPt.x, worldPt.y)
    eraseAtWorldPoint(worldPt)
    return
  }

  // Marquee selection update
  if (marqueeStartWorld) {
    marqueeBox.value = {
      x: Math.min(marqueeStartWorld.x, worldPt.x),
      y: Math.min(marqueeStartWorld.y, worldPt.y),
      width: Math.abs(worldPt.x - marqueeStartWorld.x),
      height: Math.abs(worldPt.y - marqueeStartWorld.y)
    }
    return
  }

  // Active shape / card / line / connector / pen creation
  if (!creatingId) return
  const idx = store.objects.findIndex((o) => o.id === creatingId)
  if (idx === -1) return
  const current = store.objects[idx]

  if (
    current.type === 'rectangle' ||
    current.type === 'ellipse' ||
    current.type === 'diamond' ||
    current.type === 'triangle' ||
    current.type === 'card' ||
    current.type === 'frame'
  ) {
    const shift = Boolean(e?.evt?.shiftKey)
    let w = worldPt.x - createStartWorld.x
    let h = worldPt.y - createStartWorld.y
    if (shift) {
      const m = Math.max(Math.abs(w), Math.abs(h))
      w = (w < 0 ? -1 : 1) * m
      h = (h < 0 ? -1 : 1) * m
    }
    const nx = w < 0 ? createStartWorld.x + w : createStartWorld.x
    const ny = h < 0 ? createStartWorld.y + h : createStartWorld.y
    const nextShape = {
      ...current,
      x: nx,
      y: ny,
      width: Math.max(8, Math.abs(w)),
      height: Math.max(8, Math.abs(h))
    } as BoardObject
    store.objects[idx] = nextShape
    store.broadcastLiveEvent('draw', [nextShape])
    return
  }

  if (current.type === 'line') {
    const dx = worldPt.x - createStartWorld.x
    const dy = worldPt.y - createStartWorld.y
    const nextLine: LineObject = {
      ...current,
      points: [0, 0, dx, dy],
      width: Math.max(4, Math.abs(dx)),
      height: Math.max(4, Math.abs(dy))
    }
    store.objects[idx] = nextLine
    store.broadcastLiveEvent('draw', [nextLine])
    return
  }

  if (current.type === 'connector') {
    const snap = findSnapAnchorAtWorld(worldPt, current.fromId || undefined)
    snapTarget.value = snap
    const nextConn: ConnectorObject = {
      ...current,
      toId: snap ? snap.objectId : null,
      toAnchor: snap ? snap.side : 'left',
      endPoint: snap ? { ...snap.point } : { ...worldPt }
    }
    store.objects[idx] = nextConn
    store.broadcastLiveEvent('connect', [nextConn])
    return
  }

 /* if (current.type === 'pen' || current.type === 'brush') {
    const relX = worldPt.x - current.x
    const relY = worldPt.y - current.y
    const pts = current.points
    const lastX = pts[pts.length - 2]
    const lastY = pts[pts.length - 1]
    if (Math.hypot(relX - lastX, relY - lastY) >= 1.5 / store.viewport.scale) {
      const nextStroke: FreehandObject = {
        ...current,
        points: [...pts, relX, relY]
      }
      store.objects[idx] = nextStroke
      store.broadcastLiveEvent('draw', [nextStroke])
    }
  }*/

  if (current.type === 'pen' || current.type === 'brush') {
    const relX = Number((worldPt.x - current.x).toFixed(2))
    const relY =Number((worldPt.y - current.y).toFixed(2))
    const pts = current.points
    const lastX = Number(pts[pts.length - 2].toFixed(2))
    const lastY =Number( pts[pts.length - 1].toFixed(2))
    if (Math.hypot(relX - lastX, relY - lastY) >= 1.5 / store.viewport.scale) {
      const nextStroke: FreehandObject = {
        ...current,
        points: [...pts, relX, relY]
      }
      store.objects[idx] = nextStroke
      store.broadcastLiveEvent('draw', [nextStroke])
    }
  }
}

function handlePointerUp() {
  if (isPanning.value) {
    isPanning.value = false
    return
  }

  if (isErasing) {
    isErasing = false
    erasedInStroke.clear()
    fx.setPressed(false)
    return
  }

  if (isLasering) {
    endLaserStroke()
    return
  }

  if (marqueeStartWorld && marqueeBox.value) {
    const box = marqueeBox.value
    if (box.width > 3 || box.height > 3) {
      const hits = store.sortedObjects
        .filter((obj) => {
          const b = getObjectWorldBounds(obj, store.objectsMap)
          if (obj.type === 'frame') {
            // Frames are only picked when fully enclosed, so marquee-selecting inside one never grabs it
            return b.x >= box.x && b.y >= box.y && b.x + b.width <= box.x + box.width && b.y + b.height <= box.y + box.height
          }
          return boxesIntersect(box, b)
        })
        .map((o) => o.id)
      setTimeout(()=>{
        store.selectedIds = Array.from(new Set([...store.selectedIds, ...hits]))
      })

    }
    marqueeStartWorld = null
    marqueeBox.value = null
    return
  }

  if (creatingId) {
    const finishedId = creatingId
    creatingId = null
    snapTarget.value = null

    const idx = store.objects.findIndex((o) => o.id === finishedId)
    if (idx === -1) return
    const created = store.objects[idx]

    // If user clicked without dragging, give sensible default dimensions for shapes & cards
    if (
      created.type === 'rectangle' ||
      created.type === 'ellipse' ||
      created.type === 'diamond' ||
      created.type === 'triangle'
    ) {
      if (created.width < 18 && created.height < 18) {
        created.width = 160
        created.height = 110
      }
    } else if (created.type === 'frame') {
      if (created.width < 30 && created.height < 30) {
        created.width = 480
        created.height = 320
      } else {
        created.width = Math.max(created.width, 80)
        created.height = Math.max(created.height, 60)
      }
    } else if (created.type === 'card') {
      if (created.width < 30 && created.height < 30) {
        created.width = 240
        created.height = 155
      }
    } else if (created.type === 'line') {
      const len = Math.hypot(created.points[2] - created.points[0], created.points[3] - created.points[1])
      if (len < 12) {
        created.points = [0, 0, 140, 0]
        created.width = 140
      }
    } else if (created.type === 'connector') {
      const pts = getConnectorPoints(created, store.objectsMap)
      const len = Math.hypot(pts[pts.length - 2] - pts[0], pts[pts.length - 1] - pts[1])
      if (len < 10 && !created.toId) {
        created.endPoint = { x: created.startPoint.x + 150, y: created.startPoint.y }
      }
    }

    // Remove temporary draft and commit via store.addObject so own-history + BroadcastChannel fire cleanly
    store.objects.splice(idx, 1)
    store.addObject(created, true)

    // Keep Pen & Brush active for rapid sketching; switch other shape/card/connector tools to Select
    if (created.type !== 'pen' && created.type !== 'brush') {
      store.setTool('select')
      store.selectedIds = [created.id]
    }
  }
}

function handleStageClick(e: any) {
  // Do not deselect or interrupt if inline editor was just opened (e.g., placing a new Text object)
  if (inlineEditor.value) return
  const stage = stageRef.value?.getNode?.()
  if (e.target === stage && store.activeTool === 'select' && !marqueeBox.value) {
    store.selectedIds = []
  }
}

function eraseAtWorldPoint(worldPt: { x: number; y: number }) {
  const hitBox = {
    x: worldPt.x - 10 / store.viewport.scale,
    y: worldPt.y - 10 / store.viewport.scale,
    width: 20 / store.viewport.scale,
    height: 20 / store.viewport.scale
  }
  const toDelete: string[] = []
  for (const obj of store.sortedObjects) {
    if (erasedInStroke.has(obj.id)) continue
    const ob = getObjectWorldBounds(obj, store.objectsMap)
    const touched =
      obj.type === 'frame'
        ? frameOutlineHit(ob, hitBox, frameTitleMetrics(store.viewport.scale).offset)
        : boxesIntersect(hitBox, ob)
    if (touched) {
      erasedInStroke.add(obj.id)
      toDelete.push(obj.id)
    }
  }
  if (toDelete.length > 0) {
    eraseWithEffect(toDelete)
  }
}

// Eraser effect: snapshot each object, fade/blur it out as a "ghost", scatter particles, then delete for real
function eraseWithEffect(ids: string[]) {
  const vp = store.viewport
  const particleColorFallback = store.isDark ? '#cbd5e1' : '#64748b'
  for (const id of ids) {
    const obj = store.objectsMap.get(id)
    if (!obj) continue
    const bounds = getObjectWorldBounds(obj, store.objectsMap)
    const color =
      (obj.type === 'pen' || obj.type === 'brush' || obj.type === 'line' || obj.type === 'connector'
        ? obj.stroke
        : obj.fill && obj.fill !== 'transparent'
          ? obj.fill
          : obj.stroke) || particleColorFallback
    const area = Math.max(1, bounds.width * bounds.height * vp.scale * vp.scale)
    const count = Math.round(Math.min(90, Math.max(12, Math.sqrt(area) / 3)))
    fx.burstInRect(bounds, color && color !== 'transparent' ? color : particleColorFallback, count, vp.scale)

    // Snapshot the live Konva node (screen-space pixels) for the dissolve ghost
    const node = nodeRefs.get(id)
    if (node && typeof node.toCanvas === 'function') {
      try {
        const box = node.getClientRect()
        if (box.width > 1 && box.height > 1 && box.width < 4000 && box.height < 4000) {
          const cv = node.toCanvas({ pixelRatio: 1 }) as HTMLCanvasElement
          fx.addGhost(cv, (box.x - vp.x) / vp.scale, (box.y - vp.y) / vp.scale, box.width / vp.scale, box.height / vp.scale)
        }
      } catch {
        // snapshot is purely cosmetic
      }
    }
  }
  store.deleteObjects(ids, true)
}

// Laser pointer helpers
function pushLaserPoint(wx: number, wy: number) {
  fx.addLaserPoint(store.currentUser.id, store.currentUser.color, wx, wy)
  store.broadcastLaser(wx, wy)
}

function endLaserStroke() {
  if (!isLasering) return
  isLasering = false
  fx.endLaserStroke(store.currentUser.id)
  store.broadcastLaser(0, 0, true)
}

function onWorkspacePointerLeave() {
  if (isLasering) endLaserStroke()
  if (isErasing) {
    isErasing = false
    erasedInStroke.clear()
  }
  fx.hidePointer()
}

// ============================================================================
// Touch Screen Gestures (Two-finger Pinch-to-Zoom & Pan + Single-finger Draw/Move)
// ============================================================================

function handleTouchStart(e: any) {
  const touches: TouchList | undefined = e.evt?.touches
  if (touches && touches.length >= 2) {
    e.evt.preventDefault()
    isMultiTouchGesture = true
    if (creatingId) {
      const cancelIdx = store.objects.findIndex((o) => o.id === creatingId)
      if (cancelIdx !== -1) store.objects.splice(cancelIdx, 1)
      store.broadcastLiveEvent('cancel', [], [creatingId], true)
      creatingId = null
    }
    marqueeStartWorld = null
    marqueeBox.value = null

    const t1 = touches[0]
    const t2 = touches[1]
    const rect = containerRef.value?.getBoundingClientRect()
    const ox = rect?.left ?? 0
    const oy = rect?.top ?? 0

    lastPinchDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)
    lastPinchCenter = {
      x: (t1.clientX + t2.clientX) / 2 - ox,
      y: (t1.clientY + t2.clientY) / 2 - oy
    }
    return
  }

  isMultiTouchGesture = false
  handlePointerDown(e)
}

function handleTouchMove(e: any) {
  const touches: TouchList | undefined = e.evt?.touches
  if (touches && touches.length >= 2) {
    e.evt.preventDefault()
    isMultiTouchGesture = true
    const t1 = touches[0]
    const t2 = touches[1]
    const rect = containerRef.value?.getBoundingClientRect()
    const ox = rect?.left ?? 0
    const oy = rect?.top ?? 0

    const newDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)
    const newCenter = {
      x: (t1.clientX + t2.clientX) / 2 - ox,
      y: (t1.clientY + t2.clientY) / 2 - oy
    }

    if (lastPinchCenter && lastPinchDist > 0) {
      const scaleFactor = newDist / lastPinchDist
      const oldScale = store.viewport.scale
      const nextScale = Math.min(4, Math.max(0.12, oldScale * scaleFactor))

      const pointTo = {
        x: (lastPinchCenter.x - store.viewport.x) / oldScale,
        y: (lastPinchCenter.y - store.viewport.y) / oldScale
      }

      const nextX = newCenter.x - pointTo.x * nextScale
      const nextY = newCenter.y - pointTo.y * nextScale

      store.setViewport({ x: nextX, y: nextY, scale: nextScale })
    }

    lastPinchDist = newDist
    lastPinchCenter = newCenter
    return
  }

  if (!isMultiTouchGesture) {
    handlePointerMove(e)
  }
}

function handleTouchEnd(e: any) {
  const touches: TouchList | undefined = e.evt?.touches
  if (!touches || touches.length === 0) {
    if (isMultiTouchGesture) {
      isMultiTouchGesture = false
      lastPinchDist = 0
      lastPinchCenter = null
      return
    }
    handlePointerUp()
  }
}

// ============================================================================
// Dragging, Resizing, Rotating & Smart Connector Endpoint Re-attachment
// ============================================================================

function beginSelectionDragSession() {
  if (isMultiDragSession) return
  isMultiDragSession = true
  store.isInteracting = true

  // Dragging a frame also moves everything inside it (recursively through nested frames)
  dragExtraStart.clear()
  const extras = getFrameDescendants(store.selectedIds, store.objects, store.objectsMap)
  dragExtraIds = extras.map((o) => o.id)
  for (const o of extras) {
    if (o.type === 'connector') continue
    const kn = nodeRefs.get(o.id)
    dragExtraStart.set(o.id, { x: kn ? kn.x() : o.x, y: kn ? kn.y() : o.y })
  }
  store.beginHistoryTransaction(dragMoveIds())

  dragInitialConnectors.clear()
  dragFirstRefStart = null

  const selectedSet = new Set(dragMoveIds())
  dragHasDependentConnectors = store.objects.some(
    (o) =>
      o.type === 'connector' &&
      (selectedSet.has(o.id) ||
        (o.fromId !== null && selectedSet.has(o.fromId)) ||
        (o.toId !== null && selectedSet.has(o.toId)))
  )

  for (const id of dragMoveIds()) {
    const obj = store.objectsMap.get(id)
    if (!obj) continue
    if (obj.type === 'connector') {
      dragInitialConnectors.set(id, {
        startPoint: { ...obj.startPoint },
        endPoint: { ...obj.endPoint }
      })
    } else if (!dragFirstRefStart && !dragExtraStart.has(id)) {
      const kn = nodeRefs.get(id)
      dragFirstRefStart = {
        id,
        x: kn ? kn.x() : obj.x,
        y: kn ? kn.y() : obj.y
      }
    }
  }
}

/**
 * Coalesce all K simultaneous Konva `_proxyDrag` node dragmove events into AT MOST ONE
 * execution per animation frame (`requestAnimationFrame`).
 * - If no Smart Connector depends on the dragged selection, we DO NOT mutate Pinia `store.objects`
 *   on every frame (letting Konva move the canvas nodes natively at 0ms VDOM overhead!) and only
 *   stream lightweight `board:live` snapshots to collaborating tabs!
 * - If a Smart Connector is attached to a dragged node, we update only once per frame so the
 *   connector arrow follows smoothly.
 */
function scheduleSelectionDragFrame() {
  if (dragSyncRafId !== null) return
  dragSyncRafId = requestAnimationFrame(() => {
    dragSyncRafId = null
    if (!isMultiDragSession) return
    syncAllSelectedNodesFromKonva(false)
  })
}

function syncAllSelectedNodesFromKonva(commitFinalPatch: boolean) {
  if (store.selectedIds.length === 0) return

  let deltaX = 0
  let deltaY = 0
  if (dragFirstRefStart) {
    const refNode = nodeRefs.get(dragFirstRefStart.id)
    if (refNode) {
      deltaX = refNode.x() - dragFirstRefStart.x
      deltaY = refNode.y() - dragFirstRefStart.y
    }
  }

  // Frame contents are not dragged by Konva: move their nodes by the same delta
  for (const [id, start] of dragExtraStart) {
    const kn = nodeRefs.get(id)
    if (kn) kn.position({ x: start.x + deltaX, y: start.y + deltaY })
  }

  // Fast zero-VDOM-overhead path during live drag when no Smart Connector needs reactive anchor math:
  // Konva already moved the canvas nodes directly; we just broadcast live coordinates to remote tabs!
  if (!commitFinalPatch && !dragHasDependentConnectors) {
    const livePayload: BoardObject[] = []
    const now = Date.now()
    for (const id of dragMoveIds()) {
      const targetObj = store.objectsMap.get(id)
      const kn = nodeRefs.get(id)
      if (!targetObj || !kn || targetObj.type === 'connector') continue
      livePayload.push({
        ...targetObj,
        x: kn.x(),
        y: kn.y(),
        updatedAt: now
      })
    }
    if (livePayload.length > 0) {
      store.broadcastLiveEvent('move', livePayload)
    }
    return
  }

  const patches: Array<{ id: string; patch: Partial<BoardObject> }> = []

  for (const id of dragMoveIds()) {
    const targetObj = store.objectsMap.get(id)
    if (!targetObj) continue

    if (targetObj.type === 'connector') {
      const initConn = dragInitialConnectors.get(id)
      if (initConn && (!targetObj.fromId || !targetObj.toId)) {
        patches.push({
          id,
          patch: {
            startPoint: targetObj.fromId
              ? targetObj.startPoint
              : { x: initConn.startPoint.x + deltaX, y: initConn.startPoint.y + deltaY },
            endPoint: targetObj.toId
              ? targetObj.endPoint
              : { x: initConn.endPoint.x + deltaX, y: initConn.endPoint.y + deltaY }
          } as Partial<ConnectorObject>
        })
      }
      continue
    }

    const kn = nodeRefs.get(id)
    if (!kn) continue
    patches.push({
      id,
      patch: {
        x: kn.x(),
        y: kn.y()
      }
    })
  }

  if (patches.length === 0) return

  if (commitFinalPatch) {
    store.updateMultipleObjects(patches, { recordHistory: false, broadcast: true })
  } else {
    store.updateMultipleObjects(patches, {
      recordHistory: false,
      broadcast: false,
      liveAction: 'move'
    })
  }
}

function finishSelectionDragSession() {
  if (!isMultiDragSession) return
  if (dragSyncRafId !== null) {
    cancelAnimationFrame(dragSyncRafId)
    dragSyncRafId = null
  }
  syncAllSelectedNodesFromKonva(true)
  store.commitHistoryTransaction(dragMoveIds(), 'Move objects')
  isMultiDragSession = false
  store.isInteracting = false
  dragHasDependentConnectors = false
  dragInitialConnectors.clear()
  dragFirstRefStart = null
  dragExtraIds = []
  dragExtraStart.clear()
}

function onObjectDragStart(_e: any, obj: BoardObject) {
  if (store.readOnly) return
  if (!store.selectedIds.includes(obj.id)) {
    store.selectedIds = [obj.id]
  }
  beginSelectionDragSession()
}

function onObjectDragMove(_e: any, _obj: BoardObject) {
  if (store.readOnly) return
  broadcastCurrentStageCursor()
  if (!isMultiDragSession) beginSelectionDragSession()
  scheduleSelectionDragFrame()
}

function onObjectDragEnd(_e: any, _obj: BoardObject) {
  if (store.readOnly) return
  queueMicrotask(() => {
    finishSelectionDragSession()
  })
}

function onTransformerDragStart() {
  if (store.readOnly || store.selectedIds.length === 0) return
  beginSelectionDragSession()
}

function onTransformerDragMove() {
  if (store.readOnly || store.selectedIds.length === 0) return
  broadcastCurrentStageCursor()
  if (!isMultiDragSession) beginSelectionDragSession()
  scheduleSelectionDragFrame()
}

function onTransformerDragEnd() {
  if (store.readOnly) return
  queueMicrotask(() => {
    finishSelectionDragSession()
  })
}

function onTransformStart(obj: BoardObject) {
  if (store.readOnly) return
  store.isInteracting = true
  const ids = store.selectedIds.includes(obj.id) ? store.selectedIds : [obj.id]
  store.beginHistoryTransaction(ids)
}

function onShapeGroupTransform(e: any, obj: ShapeObject) {
  broadcastCurrentStageCursor()
  const node = e.target
  const scaleX = node.scaleX()
  const scaleY = node.scaleY()
  node.scaleX(1)
  node.scaleY(1)
  store.updateObject(
    obj.id,
    {
      x: node.x(),
      y: node.y(),
      width: Math.max(24, obj.width * scaleX),
      height: Math.max(24, obj.height * scaleY),
      rotation: node.rotation()
    },
    { recordHistory: false, broadcast: false, liveAction: 'transform' }
  )
}

function onShapeGroupTransformEnd(e: any, obj: ShapeObject) {
  const node = e.target
  const scaleX = node.scaleX()
  const scaleY = node.scaleY()
  node.scaleX(1)
  node.scaleY(1)
  store.updateObject(
    obj.id,
    {
      x: node.x(),
      y: node.y(),
      width: Math.max(24, obj.width * scaleX),
      height: Math.max(24, obj.height * scaleY),
      rotation: node.rotation()
    },
    { recordHistory: false, broadcast: true }
  )
  store.commitHistoryTransaction(store.selectedIds, 'Transform shape')
  store.isInteracting = false
}

function onFrameTransform(e: any, obj: FrameObject) {
  broadcastCurrentStageCursor()
  const node = e.target
  const scaleX = node.scaleX()
  const scaleY = node.scaleY()
  node.scaleX(1)
  node.scaleY(1)
  store.updateObject(
    obj.id,
    {
      x: node.x(),
      y: node.y(),
      width: Math.max(80, obj.width * scaleX),
      height: Math.max(60, obj.height * scaleY),
      rotation: 0
    },
    { recordHistory: false, broadcast: false, liveAction: 'transform' }
  )
}

function onFrameTransformEnd(e: any, obj: FrameObject) {
  const node = e.target
  const scaleX = node.scaleX()
  const scaleY = node.scaleY()
  node.scaleX(1)
  node.scaleY(1)
  store.updateObject(
    obj.id,
    {
      x: node.x(),
      y: node.y(),
      width: Math.max(80, obj.width * scaleX),
      height: Math.max(60, obj.height * scaleY),
      rotation: 0
    },
    { recordHistory: false, broadcast: true }
  )
  store.commitHistoryTransaction(store.selectedIds, 'Resize frame')
  store.isInteracting = false
}

function onCardTransform(e: any, obj: CardObject) {
  broadcastCurrentStageCursor()
  const node = e.target
  const scaleX = node.scaleX()
  const scaleY = node.scaleY()
  node.scaleX(1)
  node.scaleY(1)
  store.updateObject(
    obj.id,
    {
      x: node.x(),
      y: node.y(),
      width: Math.max(120, obj.width * scaleX),
      height: Math.max(90, obj.height * scaleY),
      rotation: node.rotation()
    },
    { recordHistory: false, broadcast: false, liveAction: 'transform' }
  )
}

function onCardTransformEnd(e: any, obj: CardObject) {
  const node = e.target
  const scaleX = node.scaleX()
  const scaleY = node.scaleY()
  node.scaleX(1)
  node.scaleY(1)
  store.updateObject(
    obj.id,
    {
      x: node.x(),
      y: node.y(),
      width: Math.max(120, obj.width * scaleX),
      height: Math.max(90, obj.height * scaleY),
      rotation: node.rotation()
    },
    { recordHistory: false, broadcast: true }
  )
  store.commitHistoryTransaction(store.selectedIds, 'Resize card')
  store.isInteracting = false
}

function onPolyTransform(e: any, obj: LineObject | FreehandObject) {
  broadcastCurrentStageCursor()
  const node = e.target
  const scaleX = node.scaleX()
  const scaleY = node.scaleY()
  const previewPoints = obj.points.map((val, idx) => (idx % 2 === 0 ? val * scaleX : val * scaleY))
  store.broadcastLiveEvent('transform', [
    {
      ...obj,
      x: node.x(),
      y: node.y(),
      rotation: node.rotation(),
      points: previewPoints
    }
  ])
}

function onPolyTransformEnd(e: any, obj: LineObject | FreehandObject) {
  const node = e.target
  const scaleX = node.scaleX()
  const scaleY = node.scaleY()
  node.scaleX(1)
  node.scaleY(1)
  const scaledPoints = obj.points.map((val, idx) => (idx % 2 === 0 ? val * scaleX : val * scaleY))
  store.updateObject(
    obj.id,
    {
      x: node.x(),
      y: node.y(),
      rotation: node.rotation(),
      points: scaledPoints,
      width: Math.max(10, obj.width * Math.abs(scaleX)),
      height: Math.max(10, obj.height * Math.abs(scaleY))
    } as Partial<BoardObject>,
    { recordHistory: false, broadcast: true }
  )
  store.commitHistoryTransaction(store.selectedIds, 'Transform stroke')
  store.isInteracting = false
}

function onTextTransform(e: any, obj: TextObject) {
  broadcastCurrentStageCursor()
  const node = e.target
  const scaleX = node.scaleX()
  const scaleY = node.scaleY()
  store.broadcastLiveEvent('transform', [
    {
      ...obj,
      x: node.x(),
      y: node.y(),
      width: Math.max(40, obj.width * Math.abs(scaleX)),
      fontSize: Math.max(10, Math.round((obj.fontSize || 20) * Math.abs(scaleY))),
      rotation: node.rotation()
    }
  ])
}

function onTextTransformEnd(e: any, obj: TextObject) {
  const node = e.target
  const scaleX = node.scaleX()
  const scaleY = node.scaleY()
  node.scaleX(1)
  node.scaleY(1)
  store.updateObject(
    obj.id,
    {
      x: node.x(),
      y: node.y(),
      width: Math.max(40, obj.width * Math.abs(scaleX)),
      fontSize: Math.max(10, Math.round((obj.fontSize || 20) * Math.abs(scaleY))),
      rotation: node.rotation()
    },
    { recordHistory: false, broadcast: true }
  )
  store.commitHistoryTransaction(store.selectedIds, 'Transform text')
  store.isInteracting = false
}

function onConnectorHandleDrag(e: any, conn: ConnectorObject, which: 'start' | 'end') {
  broadcastCurrentStageCursor()
  const node = e.target
  const worldPt = { x: node.x(), y: node.y() }
  const excludeId = which === 'start' ? conn.toId || undefined : conn.fromId || undefined
  const snap = findSnapAnchorAtWorld(worldPt, excludeId)
  snapTarget.value = snap

  if (which === 'start') {
    store.updateObject(
      conn.id,
      {
        fromId: snap ? snap.objectId : null,
        fromAnchor: snap ? snap.side : 'right',
        startPoint: snap ? { ...snap.point } : worldPt
      },
      { recordHistory: false, broadcast: false, liveAction: 'connect' }
    )
  } else {
    store.updateObject(
      conn.id,
      {
        toId: snap ? snap.objectId : null,
        toAnchor: snap ? snap.side : 'left',
        endPoint: snap ? { ...snap.point } : worldPt
      },
      { recordHistory: false, broadcast: false, liveAction: 'connect' }
    )
  }
}

function onConnectorHandleDragEnd(conn: ConnectorObject) {
  snapTarget.value = null
  const latest = store.objectsMap.get(conn.id)
  if (latest) {
    store.updateObject(conn.id, { updatedAt: Date.now() }, { recordHistory: false, broadcast: true })
  }
  store.commitHistoryTransaction([conn.id], 'Reconnect smart connector')
}

// ============================================================================
// Double-Click Inline Editing: Shape Caption, Card Title & Body, Text
// ============================================================================

function onCardDblClick(e: any, card: CardObject) {
  if (store.readOnly) return
  e.cancelBubble = true
  const ptr = getStagePointerScreen()
  const worldPt = ptr ? screenToWorld(ptr.x, ptr.y) : { x: card.x + 20, y: card.y + 60 }

  // Determine whether double-click landed inside the card header banner or body
  const headerHeight = Math.min(42, Math.max(30, card.height * 0.28))
  const localY = worldPt.y - card.y
  const field = localY <= headerHeight ? 'card-title' : 'card-body'
  openInlineEditor(e, card, field)
}

function openInlineEditor(
  e: any,
  obj: BoardObject,
  field: InlineEditorData['field'],
  selectAll = false
) {
  if (store.readOnly) return
  if (e) e.cancelBubble = true

  const rect = containerRef.value?.getBoundingClientRect()
  if (!rect) return

  const scale = store.viewport.scale
  const vx = store.viewport.x + rect.left
  const vy = store.viewport.y + rect.top

  let boxX = vx + obj.x * scale
  let boxY = vy + obj.y * scale
  let boxW = Math.max(80, obj.width * scale)
  let boxH = Math.max(36, obj.height * scale)
  let initialValue = ''
  let textAlign = 'center'
  let fontSizePx = 15 * scale
  let bg = store.isDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.94)'
  let color = '#0f172a'
  let fontWeight = '500'

  if (field === 'caption' && isBasicShape(obj)) {
    const pad = getCaptionPadding(obj)
    boxX = vx + (obj.x + pad.x) * scale
    boxY = vy + (obj.y + pad.y) * scale
    boxW = Math.max(70, (obj.width - pad.x * 2) * scale)
    boxH = Math.max(34, (obj.height - pad.y - 8) * scale)
    initialValue = obj.caption || ''
    textAlign = obj.align || 'center'
    fontSizePx = (obj.fontSize || 15) * scale
    color = obj.textColor || '#1e293b'
    bg = 'rgba(255,255,255,0.92)'
  } else if (field === 'card-title' && obj.type === 'card') {
    const headerH = Math.min(42, Math.max(30, obj.height * 0.28))
    boxX = vx + (obj.x + 6) * scale
    boxY = vy + (obj.y + 4) * scale
    boxW = Math.max(90, (obj.width - 12) * scale)
    boxH = Math.max(26, (headerH - 8) * scale)
    initialValue = obj.title || ''
    textAlign = 'left'
    fontSizePx = ((obj.fontSize || 13) + 1) * scale
    fontWeight = '700'
    bg = obj.headerFill || '#4f46e5'
    color = obj.titleColor || '#ffffff'
  } else if (field === 'card-body' && obj.type === 'card') {
    const headerH = Math.min(42, Math.max(30, obj.height * 0.28))
    boxX = vx + (obj.x + 8) * scale
    boxY = vy + (obj.y + headerH + 6) * scale
    boxW = Math.max(90, (obj.width - 16) * scale)
    boxH = Math.max(48, (obj.height - headerH - 12) * scale)
    initialValue = obj.body || ''
    textAlign = obj.align || 'left'
    fontSizePx = (obj.fontSize || 13) * scale
    bg = obj.fill || '#ffffff'
    color = obj.bodyColor || '#1e293b'
  } else if (field === 'frame-title' && obj.type === 'frame') {
    const m = frameTitleMetrics(scale)
    boxX = vx + obj.x * scale
    boxY = vy + (obj.y - m.offset) * scale
    boxW = Math.max(140, Math.min(obj.width * scale, 420))
    boxH = Math.max(28, m.height * scale)
    initialValue = obj.title || ''
    textAlign = 'left'
    fontSizePx = m.size * scale
    fontWeight = '600'
    color = store.isDark ? '#e2e8f0' : '#334155'
    bg = store.isDark ? 'rgba(15,23,42,0.96)' : 'rgba(255,255,255,0.97)'
  } else if (field === 'text' && obj.type === 'text') {
    boxX = vx + obj.x * scale
    boxY = vy + obj.y * scale
    boxW = Math.max(140, obj.width * scale)
    boxH = Math.max(48, (obj.fontSize || 20) * 2.8 * scale)
    initialValue = obj.text || ''
    textAlign = obj.align || 'left'
    fontSizePx = (obj.fontSize || 20) * scale
    color = obj.fill || (store.isDark ? '#f8fafc' : '#0f172a')
    bg = store.isDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.95)'
  }

  inlineEditor.value = {
    objectId: obj.id,
    field,
    value: initialValue,
    openedAt: Date.now(),
    style: {
      left: `${boxX}px`,
      top: `${boxY}px`,
      width: `${boxW}px`,
      height: `${boxH}px`
    },
    inputStyle: {
      fontSize: `${Math.max(12, fontSizePx)}px`,
      textAlign,
      backgroundColor: bg,
      color,
      fontWeight,
      fontFamily: 'Inter, system-ui, sans-serif'
    }
  }
  store.editingState = { objectId: obj.id, field }

  const focusEditor = () => {
    const el = inlineTextareaRef.value
    if (el) {
      el.focus()
      if (selectAll) {
        el.select()
      } else {
        el.setSelectionRange(el.value.length, el.value.length)
      }
    }
  }
  nextTick(() => {
    focusEditor()
    requestAnimationFrame(focusEditor)
  })
}

function onInlineEditorInput() {
  const ed = inlineEditor.value
  if (!ed) return
  const obj = store.objectsMap.get(ed.objectId)
  if (!obj) return

  // Stream live keystrokes to peer tabs via 'board:live' without mutating local original until commit!
  if (ed.field === 'caption' && isBasicShape(obj)) {
    store.broadcastLiveEvent('edit-text', [{ ...obj, caption: ed.value }])
  } else if (ed.field === 'card-title' && obj.type === 'card') {
    store.broadcastLiveEvent('edit-text', [{ ...obj, title: ed.value }])
  } else if (ed.field === 'card-body' && obj.type === 'card') {
    store.broadcastLiveEvent('edit-text', [{ ...obj, body: ed.value }])
  } else if (ed.field === 'text' && obj.type === 'text') {
    store.broadcastLiveEvent('edit-text', [{ ...obj, text: ed.value }])
  } else if (ed.field === 'frame-title' && obj.type === 'frame') {
    store.broadcastLiveEvent('edit-text', [{ ...obj, title: ed.value }])
  }
}

function onInlineEditorKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.preventDefault()
    const ed = inlineEditor.value
    inlineEditor.value = null
    store.editingState = null
    // Revert any live-typed preview in remote tabs back to the committed object state
    if (ed) {
      const original = store.objectsMap.get(ed.objectId)
      if (original) {
        store.broadcastLiveEvent('cancel', [original], undefined, true)
      }
    }
    return
  }
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || inlineEditor.value?.field === 'card-title' || inlineEditor.value?.field === 'frame-title')) {
    e.preventDefault()
    commitInlineEditor(true)
  }
}

function commitInlineEditor(force = false) {
  const ed = inlineEditor.value
  if (!ed) return
  // Guard against synthetic mouseup/click blur right after placing a new Text object on mousedown
  if (!force && Date.now() - ed.openedAt < 180) {
    requestAnimationFrame(() => {
      inlineTextareaRef.value?.focus()
    })
    return
  }
  inlineEditor.value = null
  store.editingState = null

  const obj = store.objectsMap.get(ed.objectId)
  if (!obj) return

  if (ed.field === 'caption' && isBasicShape(obj)) {
    if (ed.value !== obj.caption) {
      store.updateObject(obj.id, { caption: ed.value } as Partial<ShapeObject>)
    }
  } else if (ed.field === 'card-title' && obj.type === 'card') {
    if (ed.value !== obj.title) {
      store.updateObject(obj.id, { title: ed.value } as Partial<CardObject>)
    }
  } else if (ed.field === 'card-body' && obj.type === 'card') {
    if (ed.value !== obj.body) {
      store.updateObject(obj.id, { body: ed.value } as Partial<CardObject>)
    }
  } else if (ed.field === 'frame-title' && obj.type === 'frame') {
    const title = ed.value.trim() || 'Frame'
    if (title !== obj.title) {
      store.updateObject(obj.id, { title } as Partial<FrameObject>)
    }
  } else if (ed.field === 'text' && obj.type === 'text') {
    const trimmed = ed.value.trim()
    if (!trimmed) {
      store.deleteObjects([obj.id])
    } else if (ed.value !== obj.text) {
      store.updateObject(obj.id, { text: ed.value } as Partial<TextObject>)
    }
  }
}

// ============================================================================
// PNG Export (High-Resolution Full Whiteboard Bounds Export)
// ============================================================================

function exportAsPng(): string | null {
  const stage = stageRef.value?.getNode?.()
  if (!stage) return null

  // Temporarily hide transformer & snap handles for clean export
  const tr = transformerRef.value?.getNode?.()
  const prevVisible = tr ? tr.visible() : false
  if (tr) tr.visible(false)

  let dataUrl: string
  if (store.objects.length === 0) {
    dataUrl = stage.toDataURL({ pixelRatio: 2 })
  } else {
    // Compute world bounding box of all objects
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const obj of store.objects) {
      const b = getObjectWorldBounds(obj, store.objectsMap)
      const topY = obj.type === 'frame' ? b.y - frameTitleMetrics(store.viewport.scale).offset : b.y
      if (b.x < minX) minX = b.x
      if (topY < minY) minY = topY
      if (b.x + b.width > maxX) maxX = b.x + b.width
      if (b.y + b.height > maxY) maxY = b.y + b.height
    }
    const f = useSimpleWbStore().activeFile
    if(f.ID>0) {
      minX=Math.min(0 , minX)
      minY=Math.min(0 , minY)
      maxX= Math.max(f.width , maxX)
      maxY= Math.max(f.height, maxY)
    }
    const pad = 10
    const worldX = minX - pad
    const worldY = minY - pad
    const worldW = Math.max(320, maxX - minX + pad * 2)
    const worldH = Math.max(240, maxY - minY + pad * 2)

    // Render onto an offscreen canvas with solid light/dark background + Konva stage crop
    const screenX = worldX * store.viewport.scale + store.viewport.x
    const screenY = worldY * store.viewport.scale + store.viewport.y
    const screenW = worldW * store.viewport.scale
    const screenH = worldH * store.viewport.scale

    const rawUrl = stage.toDataURL({
      x: screenX,
      y: screenY,
      width: screenW,
      height: screenH,
      pixelRatio: Math.max(2, 1.5 / store.viewport.scale)
    })
    dataUrl = rawUrl
  }

  if (tr) tr.visible(prevVisible)
  return dataUrl
}

// Expose methods to parent App (for PNG export and programmatic caption/card editing)
defineExpose({
  exportAsPng,
  openEditorForObject: (id: string, field: InlineEditorData['field']) => {
    const obj = store.objectsMap.get(id)
    if (obj) openInlineEditor(null, obj, field)
  }
})

// ============================================================================
// Keyboard Shortcuts & Resize Observer
// ============================================================================

function handleKeyDown(e: KeyboardEvent) {
  const activeTag = (document.activeElement?.tagName || '').toLowerCase()
  const isTyping =
    Boolean(inlineEditor.value) ||
    activeTag === 'input' ||
    activeTag === 'textarea' ||
    (document.activeElement as HTMLElement)?.isContentEditable

  if (isTyping) return

  if (e.code === 'Space') {
    isSpacePressed.value = true
    e.preventDefault()
    return
  }

  const mod = e.metaKey || e.ctrlKey
  if (mod && e.altKey && e.code === 'KeyF') {
    e.preventDefault()
    store.frameSelection()
    return
  }
  if (mod && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    if (e.shiftKey) store.redo()
    else store.undo()
    return
  }
  if (mod && e.key.toLowerCase() === 'y') {
    e.preventDefault()
    store.redo()
    return
  }
  if (mod && e.key.toLowerCase() === 'd') {
    e.preventDefault()
    store.duplicateSelected()
    return
  }
  if (mod && e.key.toLowerCase() === 'a') {
    e.preventDefault()
    if (!store.readOnly) {
      store.selectedIds = store.sortedObjects.map((o) => o.id)
    }
    return
  }

  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (!store.readOnly && store.selectedIds.length > 0) {
      e.preventDefault()
      store.deleteObjects([...store.selectedIds])
    }
    return
  }

  if (e.key === 'Escape') {
    store.selectedIds = []
    store.setTool('select')
    return
  }

  // Single-key tool shortcuts (when not holding Ctrl/Cmd)
  if (!mod && !store.readOnly) {
    const k = e.key.toLowerCase()
    if (k === 'v') store.setTool('select')
    else if (k === 'h') store.setTool('hand')
    else if (k === 'r') store.setTool('rectangle')
    else if (k === 'o') store.setTool('ellipse')
    else if (k === 'd') store.setTool('diamond')
    else if (k === 'l') store.setTool('line')
    else if (k === 'c') store.setTool('card')
    else if (k === 'f') store.setTool('frame')
    else if (k === 'k') store.setTool('connector')
    else if (k === 't') store.setTool('text')
    else if (k === 'p') store.setTool('pen')
    else if (k === 'b') store.setTool('brush')
    else if (k === 'e') store.setTool('eraser')
    else if (k === 'x') store.setTool('laser')
  }
}

function handleKeyUp(e: KeyboardEvent) {
  if (e.code === 'Space') {
    isSpacePressed.value = false
    isPanning.value = false
  }
}

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (containerRef.value) {
    const updateDims = () => {
      if (!containerRef.value) return
      store.stageSize = {
        width: containerRef.value.clientWidth || window.innerWidth,
        height: containerRef.value.clientHeight || window.innerHeight
      }
    }
    updateDims()
    resizeObserver = new ResizeObserver(updateDims)
    resizeObserver.observe(containerRef.value)
  }

  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)
  window.addEventListener('pointermove', handleGlobalPointerMove, { passive: true })
  document.addEventListener('copy', handleCopyEvent)
  document.addEventListener('cut', handleCutEvent)
  document.addEventListener('paste', handlePasteEvent)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', handleKeyUp)
  window.removeEventListener('pointermove', handleGlobalPointerMove)
  document.removeEventListener('copy', handleCopyEvent)
  document.removeEventListener('cut', handleCutEvent)
  document.removeEventListener('paste', handlePasteEvent)
})
</script>
