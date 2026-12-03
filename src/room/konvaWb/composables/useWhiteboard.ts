import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import type {
  ToolType,
  WhiteboardElement,
  UserPresence,
  ViewportState,
  ViewportSyncPayload,
  HistoryEntry,
  ElementDiff,
  SyncMessage,
  WhiteboardExportData,
  SmartConnectorElement,
  ConnectorRouteType
} from '../types/whiteboard'
import { generateId, generateRandomIdentity, deepClone } from '../utils/identity'
import {
  getAnchorPortForSide,
  getShapeCenter,
  getElementBounds,
  computeSmartConnectorGeometry
} from '../utils/geometry'
import {useWbStore} from "@/room/konvaWb/wbStore.ts";
const wbStore = useWbStore();

const STORAGE_KEY = 'miroflow_board_v1'
const CHANNEL_NAME = 'miroflow_collab_channel_v1'
const PEER_TIMEOUT_MS = 12000

function createDefaultStarterElements(userId: string): WhiteboardElement[] {
  const now = Date.now()
  const card1Id = 'el_starter_1'
  const card2Id = 'el_starter_2'
  const diamondId = 'el_starter_3'

  const starter: WhiteboardElement[] = [
    {
      id: card1Id,
      type: 'rectangle',
      x: 140,
      y: 180,
      width: 210,
      height: 110,
      cornerRadius: 12,
      caption: 'Brainstorm Ideas\nDouble-click to edit!',
      captionColor: '#1e1b4b',
      fontSize: 17,
      fontFamily: 'Inter, system-ui, sans-serif',
      align: 'center',
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      stroke: '#4f46e5',
      strokeWidth: 2.5,
      fill: '#eef2ff',
      opacity: 1,
      zIndex: 1,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId
    },
    {
      id: diamondId,
      type: 'diamond',
      x: 450,
      y: 165,
      width: 165,
      height: 140,
      caption: 'Prototype?',
      captionColor: '#78350f',
      fontSize: 16,
      fontFamily: 'Inter, system-ui, sans-serif',
      align: 'center',
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      stroke: '#d97706',
      strokeWidth: 2.5,
      fill: '#fef3c7',
      opacity: 1,
      zIndex: 2,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId
    },
    {
      id: card2Id,
      type: 'ellipse',
      x: 720,
      y: 180,
      width: 190,
      height: 110,
      caption: 'Ship Live Sync!',
      captionColor: '#064e3b',
      fontSize: 16,
      fontFamily: 'Inter, system-ui, sans-serif',
      align: 'center',
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      stroke: '#059669',
      strokeWidth: 2.5,
      fill: '#d1fae5',
      opacity: 1,
      zIndex: 3,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId
    },
    {
      id: 'el_starter_conn_1',
      type: 'smart-connector',
      x: 353,
      y: 235,
      points: [0, 0, 94, 0],
      startBindingId: card1Id,
      endBindingId: diamondId,
      startAnchor: 'right',
      endAnchor: 'left',
      routeType: 'orthogonal',
      pointerLength: 12,
      pointerWidth: 12,
      startArrowhead: false,
      endArrowhead: true,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      stroke: '#6366f1',
      strokeWidth: 2.5,
      fill: '#6366f1',
      opacity: 0.5,
      zIndex: 7,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId
    },
    {
      id: 'el_starter_conn_2',
      type: 'smart-connector',
      x: 618,
      y: 235,
      points: [0, 0, 99, 0],
      startBindingId: diamondId,
      endBindingId: card2Id,
      startAnchor: 'right',
      endAnchor: 'left',
      routeType: 'orthogonal',
      pointerLength: 12,
      pointerWidth: 12,
      startArrowhead: false,
      endArrowhead: true,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      stroke: '#10b981',
      strokeWidth: 2.5,
      fill: '#10b981',
      opacity: 0.5,
      zIndex: 8,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId
    }
  ]

  return starter
}

// Singleton state shared across components in the same tab
const identity = generateRandomIdentity()

const currentUser = ref<UserPresence>({
  id: identity.id,
  name: identity.name,
  color: identity.color,
  cursorX: null,
  cursorY: null,
  activeTool: 'select',
  selectedIds: [],
  isReadOnly: false,
  syncViewport: false,
  lastSeen: Date.now()
})

const boardName = ref('Product Sprint Board')
const elementsMap = ref<Map<string, WhiteboardElement>>(new Map())
const selectedIds = ref<string[]>([])
const activeTool = ref<ToolType>('select')
const isReadOnly = ref(false)
const syncViewport = ref(false)
const lastToolBeforeReadOnly = ref<ToolType>('select')

const viewport = ref<ViewportState>({
  x: 60,
  y: 40,
  scale: 1
})

const viewportDimensions = ref<{ width: number; height: number }>({
  width: wbStore.boardWidth,// typeof window !== 'undefined' ? window.innerWidth : 1280,
  height: wbStore.boardHeight// typeof window !== 'undefined' ? window.innerHeight : 720
})

let isApplyingRemoteViewport = false
let watcherInitialized = false

// Default style settings for new elements
const defaultStroke = ref('#4f46e5')
const defaultFill = ref('#eef2ff')
const defaultStrokeWidth = ref(2.5)
const defaultOpacity = ref(1)
const defaultFontSize = ref(18)
const defaultConnectorRoute = ref<ConnectorRouteType>('orthogonal')
const defaultConnectorOpacity = ref(0.5)
const defaultConnectorStartArrow = ref(false)
const defaultConnectorEndArrow = ref(true)

function normalizeLegacyElement(raw: Record<string, unknown>, fallbackUserId: string): WhiteboardElement | null {
  if (!raw || typeof raw !== 'object' || typeof raw.type !== 'string') return null
  if (raw.type === 'arrow') {
    const pts = Array.isArray(raw.points) ? (raw.points as number[]) : [0, 0, 120, 0]
    return {
      ...(raw as unknown as SmartConnectorElement),
      type: 'smart-connector',
      points: pts,
      routeType: 'orthogonal',
      startAnchor: raw.startBindingId ? 'auto' : null,
      endAnchor: raw.endBindingId ? 'auto' : null,
      pointerLength: typeof raw.pointerLength === 'number' ? raw.pointerLength : 12,
      pointerWidth: typeof raw.pointerWidth === 'number' ? raw.pointerWidth : 12,
      startArrowhead: false,
      endArrowhead: true,
      createdBy: typeof raw.createdBy === 'string' ? raw.createdBy : fallbackUserId,
      updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : fallbackUserId
    }
  }
  return raw as unknown as WhiteboardElement
}

// Per-user local undo/redo stacks (tracks ONLY local tab's changes!)
const undoStack = ref<HistoryEntry[]>([])
const redoStack = ref<HistoryEntry[]>([])

// Remote collaborators synced via BroadcastChannel
const peers = ref<Map<string, UserPresence>>(new Map())

let channel: BroadcastChannel | null = null
let presenceInterval: ReturnType<typeof setInterval> | null = null
let saveTimeout: ReturnType<typeof setTimeout> | null = null
let initialized = false

export function useWhiteboard() {
  const sortedElements = computed<WhiteboardElement[]>(() => {
    const arr = Array.from(elementsMap.value.values())
    return arr.sort((a, b) => {
      if (a.zIndex !== b.zIndex) return a.zIndex - b.zIndex
      return a.id.localeCompare(b.id)
    })
  })

  const selectedElements = computed<WhiteboardElement[]>(() => {
    return selectedIds.value
      .map((id) => elementsMap.value.get(id))
      .filter((el): el is WhiteboardElement => Boolean(el))
  })

  const activePeers = computed<UserPresence[]>(() => {
    return Array.from(peers.value.values())
  })

  const canUndo = computed(() => !isReadOnly.value && undoStack.value.length > 0)
  const canRedo = computed(() => !isReadOnly.value && redoStack.value.length > 0)

  function getCurrentViewportCenter(): { x: number; y: number } {
    const scale = viewport.value.scale || 1
    return {
      x: (viewportDimensions.value.width / 2 - viewport.value.x) / scale,
      y: (viewportDimensions.value.height / 2 - viewport.value.y) / scale
    }
  }

  function buildViewportSyncPayload(): ViewportSyncPayload {
    const center = getCurrentViewportCenter()
    return {
      x: viewport.value.x,
      y: viewport.value.y,
      scale: viewport.value.scale,
      centerX: center.x,
      centerY: center.y
    }
  }

  function applyViewportPayload(payload: ViewportSyncPayload) {
    const nextScale = Math.min(5, Math.max(0.1, payload.scale || 1))
    const hasCenter =
      typeof payload.centerX === 'number' &&
      Number.isFinite(payload.centerX) &&
      typeof payload.centerY === 'number' &&
      Number.isFinite(payload.centerY)

    const nextX = hasCenter
      ? viewportDimensions.value.width / 2 - payload.centerX * nextScale
      : payload.x
    const nextY = hasCenter
      ? viewportDimensions.value.height / 2 - payload.centerY * nextScale
      : payload.y

    isApplyingRemoteViewport = true
    viewport.value = {
      scale: nextScale,
      x: nextX,
      y: nextY
    }
    queueMicrotask(() => {
      isApplyingRemoteViewport = false
    })
  }

  function setViewportDimensions(width: number, height: number) {
    if (width > 0 && height > 0) {
      viewportDimensions.value = { width, height }
    }
  }

  function getNextZIndex(): number {
    let max = 0
    for (const el of elementsMap.value.values()) {
      if (el.zIndex > max) max = el.zIndex
    }
    return max + 1
  }

  function getMinZIndex(): number {
    let min = 0
    let first = true
    for (const el of elementsMap.value.values()) {
      if (first || el.zIndex < min) {
        min = el.zIndex
        first = false
      }
    }
    return min - 1
  }

  function schedulePersist() {
    if (saveTimeout) clearTimeout(saveTimeout)
    saveTimeout = setTimeout(() => {
      try {
        const payload = {
          boardName: boardName.value,
          elements: sortedElements.value
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
      } catch {
        // Ignore storage quota errors
      }
    }, 180)
  }

  function postSync(msg: SyncMessage) {
    if (!channel) return
    try {
      channel.postMessage(deepClone(msg))
    } catch {
      // Ignore closed channel errors
    }
  }

  function broadcastPresence() {
    currentUser.value.activeTool = activeTool.value
    currentUser.value.selectedIds = [...selectedIds.value]
    currentUser.value.isReadOnly = isReadOnly.value
    currentUser.value.syncViewport = syncViewport.value
    currentUser.value.viewport = deepClone(viewport.value)
    currentUser.value.viewportCenter = getCurrentViewportCenter()
    currentUser.value.lastSeen = Date.now()
    postSync({
      type: 'presence',
      senderId: currentUser.value.id,
      presence: currentUser.value
    })
  }

  function broadcastViewportSync() {
    postSync({
      type: 'viewport-sync',
      senderId: currentUser.value.id,
      senderName: currentUser.value.name,
      viewport: buildViewportSyncPayload()
    })
  }

  function setReadOnly(nextVal: boolean) {
    if (isReadOnly.value === nextVal) return
    isReadOnly.value = nextVal
    if (nextVal) {
      lastToolBeforeReadOnly.value = activeTool.value === 'hand' ? 'select' : activeTool.value
      selectedIds.value = []
      activeTool.value = 'hand'
    } else {
      activeTool.value = lastToolBeforeReadOnly.value || 'select'
    }
    broadcastPresence()
  }

  function toggleReadOnly() {
    setReadOnly(!isReadOnly.value)
  }

  function setSyncViewport(nextVal: boolean) {
    if (syncViewport.value === nextVal) return
    syncViewport.value = nextVal
    broadcastPresence()
    if (nextVal) {
      // Align with an already-synced peer if available; otherwise broadcast our current viewport
      const syncedPeer = Array.from(peers.value.values()).find(
        (p) => p.syncViewport && (p.viewportCenter || p.viewport)
      )
      const fallbackPeer = Array.from(peers.value.values()).find(
        (p) => p.viewportCenter || p.viewport
      )
      const targetPeer = syncedPeer ?? fallbackPeer
      if (targetPeer && (targetPeer.viewportCenter || targetPeer.viewport)) {
        const scale = targetPeer.viewport?.scale ?? viewport.value.scale
        const centerX = targetPeer.viewportCenter?.x ?? 0
        const centerY = targetPeer.viewportCenter?.y ?? 0
        applyViewportPayload({
          x: targetPeer.viewport?.x ?? viewport.value.x,
          y: targetPeer.viewport?.y ?? viewport.value.y,
          scale,
          centerX,
          centerY
        })
      } else {
        broadcastViewportSync()
      }
    }
  }

  function toggleSyncViewport() {
    setSyncViewport(!syncViewport.value)
  }

  function jumpToPeerViewport(peerId: string) {
    const peer = peers.value.get(peerId)
    if (!peer || (!peer.viewportCenter && !peer.viewport)) return
    const scale = peer.viewport?.scale ?? 1
    applyViewportPayload({
      x: peer.viewport?.x ?? viewport.value.x,
      y: peer.viewport?.y ?? viewport.value.y,
      scale,
      centerX: peer.viewportCenter?.x ?? 0,
      centerY: peer.viewportCenter?.y ?? 0
    })
  }

  function updateCursor(worldX: number | null, worldY: number | null) {
    currentUser.value.cursorX = worldX
    currentUser.value.cursorY = worldY
    broadcastPresence()
  }

  function randomizeMyIdentity() {
    const next = generateRandomIdentity()
    currentUser.value.name = next.name
    currentUser.value.color = next.color
    broadcastPresence()
  }

  /**
   * Recomputes a single smart connector element from its bound shapes and anchor ports.
   */
  function recomputeSmartConnector(conn: SmartConnectorElement): SmartConnectorElement {
    const startShape = conn.startBindingId ? elementsMap.value.get(conn.startBindingId) : undefined
    const endShape = conn.endBindingId ? elementsMap.value.get(conn.endBindingId) : undefined

    let startPt = {
      x: conn.x + (conn.points[0] || 0),
      y: conn.y + (conn.points[1] || 0)
    }
    let endPt = {
      x: conn.x + (conn.points[conn.points.length - 2] || 0),
      y: conn.y + (conn.points[conn.points.length - 1] || 0)
    }
    let startNormal: { nx: number; ny: number } | null = null
    let endNormal: { nx: number; ny: number } | null = null

    if (startShape && endShape) {
      const c1 = getShapeCenter(startShape)
      const c2 = getShapeCenter(endShape)
      const pStart = getAnchorPortForSide(startShape, conn.startAnchor ?? 'auto', c2.x, c2.y)
      const pEnd = getAnchorPortForSide(endShape, conn.endAnchor ?? 'auto', pStart.x, pStart.y)
      // Second pass so auto start port also accounts for chosen end port
      const pStartRefined =
        !conn.startAnchor || conn.startAnchor === 'auto'
          ? getAnchorPortForSide(startShape, 'auto', pEnd.x, pEnd.y)
          : pStart
      startPt = { x: pStartRefined.x, y: pStartRefined.y }
      startNormal = { nx: pStartRefined.nx, ny: pStartRefined.ny }
      endPt = { x: pEnd.x, y: pEnd.y }
      endNormal = { nx: pEnd.nx, ny: pEnd.ny }
      void c1
    } else if (startShape) {
      const pStart = getAnchorPortForSide(startShape, conn.startAnchor ?? 'auto', endPt.x, endPt.y)
      startPt = { x: pStart.x, y: pStart.y }
      startNormal = { nx: pStart.nx, ny: pStart.ny }
    } else if (endShape) {
      const pEnd = getAnchorPortForSide(endShape, conn.endAnchor ?? 'auto', startPt.x, startPt.y)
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
      routeType: conn.routeType || 'orthogonal'
    })

    return {
      ...deepClone(conn),
      x: routed.x,
      y: routed.y,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      points: routed.points,
      updatedAt: Date.now(),
      updatedBy: currentUser.value.id
    }
  }

  /**
   * Recomputes attached smart connector arrows when bound shapes move/resize/rotate.
   * Returns updated connector elements if any changed.
   */
  function getUpdatedBoundArrows(changedIds: Set<string>): SmartConnectorElement[] {
    const updatedConnectors: SmartConnectorElement[] = []
    for (const el of elementsMap.value.values()) {
      if (el.type !== 'smart-connector') continue
      const hasStart = el.startBindingId && changedIds.has(el.startBindingId)
      const hasEnd = el.endBindingId && changedIds.has(el.endBindingId)
      if (!hasStart && !hasEnd) continue

      updatedConnectors.push(recomputeSmartConnector(el))
    }
    return updatedConnectors
  }

  /**
   * Commits a set of local element mutations with optional history recording and BroadcastChannel sync.
   */
  function commitLocalTransaction(
    label: string,
    mutate: (draftMap: Map<string, WhiteboardElement>) => void,
    recordHistory = true
  ) {
    if (isReadOnly.value) return
    const beforeSnapshot = new Map<string, WhiteboardElement>()
    for (const [k, v] of elementsMap.value.entries()) {
      beforeSnapshot.set(k, deepClone(v))
    }

    const nextMap = new Map<string, WhiteboardElement>()
    for (const [k, v] of elementsMap.value.entries()) {
      nextMap.set(k, deepClone(v))
    }

    mutate(nextMap)

    // Temporarily assign nextMap so bound arrows can read updated positions
    elementsMap.value = nextMap

    // Check which IDs changed so far
    const initiallyChanged = new Set<string>()
    for (const [id, afterEl] of nextMap.entries()) {
      const beforeEl = beforeSnapshot.get(id)
      if (!beforeEl || JSON.stringify(beforeEl) !== JSON.stringify(afterEl)) {
        initiallyChanged.add(id)
      }
    }

    if (initiallyChanged.size > 0) {
      const updatedArrows = getUpdatedBoundArrows(initiallyChanged)
      for (const arr of updatedArrows) {
        nextMap.set(arr.id, arr)
      }
      elementsMap.value = new Map(nextMap)
    }

    // Compute diffs
    const diffs: ElementDiff[] = []
    const upserts: WhiteboardElement[] = []
    const deletes: string[] = []

    const allIds = new Set<string>([...beforeSnapshot.keys(), ...elementsMap.value.keys()])
    for (const id of allIds) {
      const b = beforeSnapshot.get(id) ?? null
      const a = elementsMap.value.get(id) ?? null
      if (JSON.stringify(b) !== JSON.stringify(a)) {
        diffs.push({
          id,
          before: b ? deepClone(b) : null,
          after: a ? deepClone(a) : null
        })
        if (a) {
          upserts.push(deepClone(a))
        } else {
          deletes.push(id)
        }
      }
    }

    if (diffs.length === 0) return

    if (recordHistory) {
      undoStack.value.push({
        id: generateId('hist'),
        timestamp: Date.now(),
        label,
        diffs
      })
      if (undoStack.value.length > 100) {
        undoStack.value.shift()
      }
      redoStack.value = []
    }

    // Prune deleted IDs from selection
    if (deletes.length > 0) {
      const delSet = new Set(deletes)
      selectedIds.value = selectedIds.value.filter((id) => !delSet.has(id))
    }

    postSync({
      type: 'ops',
      senderId: currentUser.value.id,
      upserts,
      deletes
    })
    schedulePersist()
  }

  /**
   * Undo ONLY this user's own local changes without wiping remote peers' unrelated changes.
   */
  function undo() {
    if (isReadOnly.value) return
    const entry = undoStack.value.pop()
    if (!entry) return

    const nextMap = new Map(elementsMap.value)
    const upserts: WhiteboardElement[] = []
    const deletes: string[] = []
    const now = Date.now()

    for (let i = entry.diffs.length - 1; i >= 0; i--) {
      const diff = entry.diffs[i]
      if (diff.before === null) {
        // Element was created by us -> delete it
        nextMap.delete(diff.id)
        deletes.push(diff.id)
      } else {
        // Element was modified or deleted by us -> restore our 'before' snapshot
        const restored: WhiteboardElement = {
          ...deepClone(diff.before),
          updatedAt: now,
          updatedBy: currentUser.value.id
        }
        nextMap.set(diff.id, restored)
        upserts.push(restored)
      }
    }

    elementsMap.value = nextMap
    redoStack.value.push(entry)

    if (deletes.length > 0) {
      const delSet = new Set(deletes)
      selectedIds.value = selectedIds.value.filter((id) => !delSet.has(id))
    }

    postSync({
      type: 'ops',
      senderId: currentUser.value.id,
      upserts,
      deletes
    })
    schedulePersist()
  }

  /**
   * Redo ONLY this user's own undone changes.
   */
  function redo() {
    if (isReadOnly.value) return
    const entry = redoStack.value.pop()
    if (!entry) return

    const nextMap = new Map(elementsMap.value)
    const upserts: WhiteboardElement[] = []
    const deletes: string[] = []
    const now = Date.now()

    for (const diff of entry.diffs) {
      if (diff.after === null) {
        nextMap.delete(diff.id)
        deletes.push(diff.id)
      } else {
        const reapplied: WhiteboardElement = {
          ...deepClone(diff.after),
          updatedAt: now,
          updatedBy: currentUser.value.id
        }
        nextMap.set(diff.id, reapplied)
        upserts.push(reapplied)
      }
    }

    elementsMap.value = nextMap
    undoStack.value.push(entry)

    if (deletes.length > 0) {
      const delSet = new Set(deletes)
      selectedIds.value = selectedIds.value.filter((id) => !delSet.has(id))
    }

    postSync({
      type: 'ops',
      senderId: currentUser.value.id,
      upserts,
      deletes
    })
    schedulePersist()
  }

  /**
   * Live preview mutation during interactive drag/draw/transform (broadcasts to other tabs in real time without pushing history on every frame).
   */
  function previewElementsLive(elements: WhiteboardElement[], deletedIds: string[] = []) {
    if (isReadOnly.value) return
    const nextMap = new Map(elementsMap.value)
    const changedIds = new Set<string>()
    for (const el of elements) {
      nextMap.set(el.id, deepClone(el))
      changedIds.add(el.id)
    }
    for (const id of deletedIds) {
      nextMap.delete(id)
    }
    elementsMap.value = nextMap

    const boundArrows = changedIds.size > 0 ? getUpdatedBoundArrows(changedIds) : []
    if (boundArrows.length > 0) {
      for (const arr of boundArrows) {
        nextMap.set(arr.id, arr)
      }
      elementsMap.value = new Map(nextMap)
    }

    const upsertMap = new Map<string, WhiteboardElement>()
    for (const el of elements) {
      upsertMap.set(el.id, nextMap.get(el.id) ?? el)
    }
    for (const arr of boundArrows) {
      upsertMap.set(arr.id, arr)
    }

    postSync({
      type: 'ops',
      senderId: currentUser.value.id,
      upserts: Array.from(upsertMap.values()),
      deletes: deletedIds
    })
  }

  /**
   * Record an interactive gesture whose beforeSnapshot was captured on pointerdown
   * and whose final state is now in elementsMap.
   */
  function finalizeGestureHistory(label: string, beforeSnapshot: Map<string, WhiteboardElement>) {
    const diffs: ElementDiff[] = []
    const upserts: WhiteboardElement[] = []
    const deletes: string[] = []

    const allIds = new Set<string>([...beforeSnapshot.keys(), ...elementsMap.value.keys()])
    for (const id of allIds) {
      const b = beforeSnapshot.get(id) ?? null
      const a = elementsMap.value.get(id) ?? null
      if (JSON.stringify(b) !== JSON.stringify(a)) {
        diffs.push({
          id,
          before: b ? deepClone(b) : null,
          after: a ? deepClone(a) : null
        })
        if (a) upserts.push(deepClone(a))
        else deletes.push(id)
      }
    }

    if (diffs.length === 0) return

    undoStack.value.push({
      id: generateId('hist'),
      timestamp: Date.now(),
      label,
      diffs
    })
    if (undoStack.value.length > 100) undoStack.value.shift()
    redoStack.value = []

    postSync({
      type: 'ops',
      senderId: currentUser.value.id,
      upserts,
      deletes
    })
    schedulePersist()
  }

  function snapshotElementsMap(): Map<string, WhiteboardElement> {
    const snap = new Map<string, WhiteboardElement>()
    for (const [k, v] of elementsMap.value.entries()) {
      snap.set(k, deepClone(v))
    }
    return snap
  }

  // Selection actions
  function setTool(tool: ToolType) {
    if (isReadOnly.value && tool !== 'hand') {
      activeTool.value = 'hand'
      selectedIds.value = []
      return
    }
    activeTool.value = tool
    if (tool !== 'select') {
      selectedIds.value = []
    }
    broadcastPresence()
  }

  function setSelection(ids: string[]) {
    if (isReadOnly.value) {
      if (selectedIds.value.length > 0) {
        selectedIds.value = []
        broadcastPresence()
      }
      return
    }
    selectedIds.value = Array.from(new Set(ids)).filter((id) => elementsMap.value.has(id))
    broadcastPresence()
  }

  function toggleSelection(id: string) {
    if (isReadOnly.value) return
    if (!elementsMap.value.has(id)) return
    if (selectedIds.value.includes(id)) {
      selectedIds.value = selectedIds.value.filter((item) => item !== id)
    } else {
      selectedIds.value = [...selectedIds.value, id]
    }
    broadcastPresence()
  }

  function selectAll() {
    if (isReadOnly.value) return
    activeTool.value = 'select'
    selectedIds.value = sortedElements.value.map((el) => el.id)
    broadcastPresence()
  }

  function deleteSelected() {
    if (isReadOnly.value) return
    if (selectedIds.value.length === 0) return
    const toDelete = [...selectedIds.value]
    commitLocalTransaction('Delete selection', (draft) => {
      for (const id of toDelete) {
        draft.delete(id)
      }
    })
    selectedIds.value = []
    broadcastPresence()
  }

  function duplicateSelected() {
    if (selectedIds.value.length === 0) return
    const now = Date.now()
    const idRemap = new Map<string, string>()
    const newIds: string[] = []

    for (const id of selectedIds.value) {
      if (elementsMap.value.has(id)) {
        const nextId = generateId('el')
        idRemap.set(id, nextId)
        newIds.push(nextId)
      }
    }

    commitLocalTransaction('Duplicate selection', (draft) => {
      let z = getNextZIndex()
      for (const oldId of selectedIds.value) {
        const orig = draft.get(oldId)
        const newId = idRemap.get(oldId)
        if (!orig || !newId) continue
        const copy = deepClone(orig)
        copy.id = newId
        copy.x += 28
        copy.y += 28
        copy.zIndex = z++
        copy.createdBy = currentUser.value.id
        copy.updatedBy = currentUser.value.id
        copy.updatedAt = now
        if (copy.type === 'smart-connector') {
          copy.startBindingId = copy.startBindingId
            ? idRemap.get(copy.startBindingId) ?? null
            : null
          copy.endBindingId = copy.endBindingId
            ? idRemap.get(copy.endBindingId) ?? null
            : null
        }
        draft.set(newId, copy)
      }
    })

    selectedIds.value = newIds
    broadcastPresence()
  }

  // Z-order controls
  function bringToFront() {
    if (!selectedIds.value.length) return
    commitLocalTransaction('Bring to front', (draft) => {
      let z = getNextZIndex()
      const ordered = selectedIds.value
        .map((id) => draft.get(id))
        .filter((e): e is WhiteboardElement => Boolean(e))
        .sort((a, b) => a.zIndex - b.zIndex)
      for (const el of ordered) {
        el.zIndex = z++
        el.updatedAt = Date.now()
        el.updatedBy = currentUser.value.id
      }
    })
  }

  function sendToBack() {
    if (!selectedIds.value.length) return
    commitLocalTransaction('Send to back', (draft) => {
      const minZ = getMinZIndex()
      const ordered = selectedIds.value
        .map((id) => draft.get(id))
        .filter((e): e is WhiteboardElement => Boolean(e))
        .sort((a, b) => a.zIndex - b.zIndex)
      let z = minZ - ordered.length
      for (const el of ordered) {
        el.zIndex = z++
        el.updatedAt = Date.now()
        el.updatedBy = currentUser.value.id
      }
    })
  }

  function bringForward() {
    if (!selectedIds.value.length) return
    commitLocalTransaction('Bring forward', (draft) => {
      const list = Array.from(draft.values()).sort((a, b) => a.zIndex - b.zIndex)
      const selSet = new Set(selectedIds.value)
      for (let i = list.length - 2; i >= 0; i--) {
        if (selSet.has(list[i].id) && !selSet.has(list[i + 1].id)) {
          const tmp = list[i]
          list[i] = list[i + 1]
          list[i + 1] = tmp
        }
      }
      list.forEach((el, idx) => {
        if (el.zIndex !== idx + 1) {
          el.zIndex = idx + 1
          el.updatedAt = Date.now()
          el.updatedBy = currentUser.value.id
        }
      })
    })
  }

  function sendBackward() {
    if (!selectedIds.value.length) return
    commitLocalTransaction('Send backward', (draft) => {
      const list = Array.from(draft.values()).sort((a, b) => a.zIndex - b.zIndex)
      const selSet = new Set(selectedIds.value)
      for (let i = 1; i < list.length; i++) {
        if (selSet.has(list[i].id) && !selSet.has(list[i - 1].id)) {
          const tmp = list[i]
          list[i] = list[i - 1]
          list[i - 1] = tmp
        }
      }
      list.forEach((el, idx) => {
        if (el.zIndex !== idx + 1) {
          el.zIndex = idx + 1
          el.updatedAt = Date.now()
          el.updatedBy = currentUser.value.id
        }
      })
    })
  }

  function updateSelectedStyle(patch: Partial<WhiteboardElement>) {
    const onlySmartConnectorsSelected =
      selectedIds.value.length > 0 &&
      selectedIds.value.every((id) => elementsMap.value.get(id)?.type === 'smart-connector')

    if (patch.stroke !== undefined) defaultStroke.value = patch.stroke
    if (patch.fill !== undefined) defaultFill.value = patch.fill
    if (patch.strokeWidth !== undefined) defaultStrokeWidth.value = patch.strokeWidth
    if (patch.opacity !== undefined) {
      if (activeTool.value === 'smart-connector' || onlySmartConnectorsSelected) {
        defaultConnectorOpacity.value = patch.opacity
      } else {
        defaultOpacity.value = patch.opacity
      }
    }
    if ('fontSize' in patch && typeof patch.fontSize === 'number') {
      defaultFontSize.value = patch.fontSize
    }
    if ('routeType' in patch && typeof patch.routeType === 'string') {
      defaultConnectorRoute.value = patch.routeType as ConnectorRouteType
    }
    if ('startArrowhead' in patch && typeof patch.startArrowhead === 'boolean') {
      defaultConnectorStartArrow.value = patch.startArrowhead
    }
    if ('endArrowhead' in patch && typeof patch.endArrowhead === 'boolean') {
      defaultConnectorEndArrow.value = patch.endArrowhead
    }

    if (!selectedIds.value.length) return
    commitLocalTransaction('Update style', (draft) => {
      const now = Date.now()
      for (const id of selectedIds.value) {
        const el = draft.get(id)
        if (!el) continue
        Object.assign(el, patch, {
          updatedAt: now,
          updatedBy: currentUser.value.id
        })
        if (el.type === 'smart-connector') {
          if (patch.stroke) {
            el.fill = patch.stroke
          }
          if ('routeType' in patch) {
            // Recompute connector geometry immediately when route style changes
            elementsMap.value = draft
            const rerouted = recomputeSmartConnector(el)
            draft.set(id, rerouted)
          }
        }
      }
    })
  }

  function clearBoard() {
    if (isReadOnly.value) return
    if (elementsMap.value.size === 0) return
    commitLocalTransaction('Clear board', (draft) => {
      draft.clear()
    })
    selectedIds.value = []
    broadcastPresence()
  }

  function renameBoard(nextName: string) {
    if (isReadOnly.value) return
    boardName.value = nextName.trim() || 'Untitled Whiteboard'
    postSync({
      type: 'board-rename',
      senderId: currentUser.value.id,
      boardName: boardName.value
    })
    schedulePersist()
  }

  function buildExportJSON(): WhiteboardExportData {
    return {
      version: '1.0',
      app: 'MiroFlow Whiteboard',
      exportedAt: new Date().toISOString(),
      boardName: boardName.value,
      viewport: deepClone(viewport.value),
      elements: deepClone(sortedElements.value)
    }
  }

  function importFromJSON(rawJson: string): { count: number; name: string } {
    if (isReadOnly.value) {
      throw new Error('Board is in View Only mode. Switch to Edit mode to import.')
    }
    const parsed = JSON.parse(rawJson)
    const rawElements: unknown[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.elements)
        ? parsed.elements
        : null

    if (!rawElements) {
      throw new Error('Invalid whiteboard JSON format: missing elements array.')
    }

    const validTypes = new Set([
      'card',
      'line',
      'triangle',
      'rectangle',
      'ellipse',
      'diamond',
      'text',
      'pen',
      'brush',
      'smart-connector',
      'arrow'
    ])

    const sanitized: WhiteboardElement[] = []
    let z = 1
    for (const item of rawElements) {
      if (!item || typeof item !== 'object') continue
      const obj = item as Record<string, unknown>
      if (typeof obj.type !== 'string' || !validTypes.has(obj.type)) continue
      const normalized = normalizeLegacyElement(obj, currentUser.value.id)
      if (!normalized) continue
      const el = {
        ...normalized,
        id: typeof normalized.id === 'string' && normalized.id ? normalized.id : generateId('el'),
        x: typeof normalized.x === 'number' ? normalized.x : 0,
        y: typeof normalized.y === 'number' ? normalized.y : 0,
        rotation: typeof normalized.rotation === 'number' ? normalized.rotation : 0,
        scaleX: typeof normalized.scaleX === 'number' ? normalized.scaleX : 1,
        scaleY: typeof normalized.scaleY === 'number' ? normalized.scaleY : 1,
        stroke: typeof normalized.stroke === 'string' ? normalized.stroke : '#4f46e5',
        strokeWidth: typeof normalized.strokeWidth === 'number' ? normalized.strokeWidth : 2,
        fill: typeof normalized.fill === 'string' ? normalized.fill : 'transparent',
        opacity: typeof normalized.opacity === 'number' ? normalized.opacity : 1,
        zIndex: typeof normalized.zIndex === 'number' ? normalized.zIndex : z++,
        updatedAt: Date.now(),
        createdBy: typeof normalized.createdBy === 'string' ? normalized.createdBy : currentUser.value.id,
        updatedBy: currentUser.value.id
      } as WhiteboardElement
      sanitized.push(el)
    }

    if (typeof parsed?.boardName === 'string' && parsed.boardName.trim()) {
      boardName.value = parsed.boardName.trim()
    }

    if (
      parsed?.viewport &&
      typeof parsed.viewport.x === 'number' &&
      typeof parsed.viewport.y === 'number' &&
      typeof parsed.viewport.scale === 'number'
    ) {
      viewport.value = {
        x: parsed.viewport.x,
        y: parsed.viewport.y,
        scale: Math.min(5, Math.max(0.1, parsed.viewport.scale))
      }
    }

    // Record as undoable local transaction so user can even undo a JSON import!
    commitLocalTransaction('Import JSON board', (draft) => {
      draft.clear()
      for (const el of sanitized) {
        draft.set(el.id, el)
      }
    })

    postSync({
      type: 'board-rename',
      senderId: currentUser.value.id,
      boardName: boardName.value
    })

    selectedIds.value = []
    return { count: sanitized.length, name: boardName.value }
  }

  function handleIncomingSync(event: MessageEvent<SyncMessage>) {
    const msg = event.data
    if (!msg || typeof msg !== 'object' || msg.senderId === currentUser.value.id) return

    if (msg.type === 'hello') {
      const nextPeers = new Map(peers.value)
      nextPeers.set(msg.senderId, { ...msg.presence, lastSeen: Date.now() })
      peers.value = nextPeers

      // Reply with our presence and current full board state so newly opened tab syncs immediately
      broadcastPresence()
      if (elementsMap.value.size > 0) {
        postSync({
          type: 'full-state',
          senderId: currentUser.value.id,
          boardName: boardName.value,
          elements: sortedElements.value
        })
      }
      return
    }

    if (msg.type === 'presence') {
      const nextPeers = new Map(peers.value)
      nextPeers.set(msg.senderId, { ...msg.presence, lastSeen: Date.now() })
      peers.value = nextPeers
      return
    }

    if (msg.type === 'leave') {
      const nextPeers = new Map(peers.value)
      nextPeers.delete(msg.senderId)
      peers.value = nextPeers
      return
    }

    if (msg.type === 'full-state') {
      const nextMap = new Map(elementsMap.value)
      for (const el of msg.elements) {
        const existing = nextMap.get(el.id)
        if (!existing || el.updatedAt >= existing.updatedAt) {
          nextMap.set(el.id, el)
        }
      }
      elementsMap.value = nextMap
      if (msg.boardName) boardName.value = msg.boardName
      schedulePersist()
      return
    }

    if (msg.type === 'ops') {
      const nextMap = new Map(elementsMap.value)
      for (const el of msg.upserts) {
        nextMap.set(el.id, el)
      }
      for (const delId of msg.deletes) {
        nextMap.delete(delId)
      }
      elementsMap.value = nextMap
      if (msg.deletes.length > 0) {
        const delSet = new Set(msg.deletes)
        selectedIds.value = selectedIds.value.filter((id) => !delSet.has(id))
      }
      schedulePersist()
      return
    }

    if (msg.type === 'board-rename') {
      boardName.value = msg.boardName
      schedulePersist()
      return
    }

    if (msg.type === 'board-replace') {
      const nextMap = new Map<string, WhiteboardElement>()
      for (const el of msg.elements) {
        nextMap.set(el.id, el)
      }
      elementsMap.value = nextMap
      boardName.value = msg.boardName
      selectedIds.value = []
      schedulePersist()
      return
    }

    if (msg.type === 'viewport-sync') {
      // Update sender peer's cached viewport info
      const existingPeer = peers.value.get(msg.senderId)
      if (existingPeer) {
        const nextPeers = new Map(peers.value)
        nextPeers.set(msg.senderId, {
          ...existingPeer,
          viewport: {
            x: msg.viewport.x,
            y: msg.viewport.y,
            scale: msg.viewport.scale
          },
          viewportCenter: {
            x: msg.viewport.centerX,
            y: msg.viewport.centerY
          },
          lastSeen: Date.now()
        })
        peers.value = nextPeers
      }

      if (syncViewport.value) {
        applyViewportPayload(msg.viewport)
      }
    }
  }

  function initStore() {
    if (initialized) return
    initialized = true

    // Load saved board from localStorage or seed starter elements
    let loaded = false
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && Array.isArray(parsed.elements)) {
          const map = new Map<string, WhiteboardElement>()
          for (const rawEl of parsed.elements) {
            const el = normalizeLegacyElement(rawEl, currentUser.value.id)
            if (el && el.id) map.set(el.id, el)
          }
          elementsMap.value = map
          // Recompute starter/saved smart connectors once so paths match smart routing
          for (const [id, el] of map.entries()) {
            if (el.type === 'smart-connector' && (el.startBindingId || el.endBindingId)) {
              map.set(id, recomputeSmartConnector(el))
            }
          }
          elementsMap.value = new Map(map)
          if (parsed.boardName) boardName.value = parsed.boardName
          loaded = true
        }
      }
    } catch {
      // Ignore corrupt localStorage
    }

    if (!loaded) {
      const starter = createDefaultStarterElements(currentUser.value.id)
      const map = new Map<string, WhiteboardElement>()
      for (const el of starter) map.set(el.id, el)
      elementsMap.value = map
      for (const [id, el] of map.entries()) {
        if (el.type === 'smart-connector') {
          map.set(id, recomputeSmartConnector(el))
        }
      }
      elementsMap.value = new Map(map)
      schedulePersist()
    }

    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME)
      channel.onmessage = handleIncomingSync
      currentUser.value.isReadOnly = isReadOnly.value
      currentUser.value.syncViewport = syncViewport.value
      currentUser.value.viewport = deepClone(viewport.value)
      currentUser.value.viewportCenter = getCurrentViewportCenter()
      postSync({
        type: 'hello',
        senderId: currentUser.value.id,
        presence: currentUser.value
      })
    }

    if (!watcherInitialized) {
      watcherInitialized = true
      watch(
        viewport,
        () => {
          if (isApplyingRemoteViewport) return
          if (syncViewport.value) {
            broadcastViewportSync()
          }
        },
        { deep: true }
      )
    }

    const handleBeforeUnload = () => {
      postSync({
        type: 'leave',
        senderId: currentUser.value.id
      })
    }
    window.addEventListener('beforeunload', handleBeforeUnload)

    presenceInterval = setInterval(() => {
      broadcastPresence()
      const now = Date.now()
      let changed = false
      const nextPeers = new Map(peers.value)
      for (const [id, p] of nextPeers.entries()) {
        if (now - p.lastSeen > PEER_TIMEOUT_MS) {
          nextPeers.delete(id)
          changed = true
        }
      }
      if (changed) peers.value = nextPeers
    }, 3000)
  }

  onMounted(() => {
    initStore()
  })

  onUnmounted(() => {
    // Keep singleton channel alive while app runs
  })

  return {
    currentUser,
    boardName,
    elementsMap,
    sortedElements,
    selectedIds,
    selectedElements,
    activeTool,
    isReadOnly,
    syncViewport,
    viewport,
    activePeers,
    canUndo,
    canRedo,
    defaultStroke,
    defaultFill,
    defaultStrokeWidth,
    defaultOpacity,
    defaultFontSize,
    defaultConnectorRoute,
    defaultConnectorOpacity,
    defaultConnectorStartArrow,
    defaultConnectorEndArrow,
    recomputeSmartConnector,
    getNextZIndex,
    setTool,
    setReadOnly,
    toggleReadOnly,
    setSyncViewport,
    toggleSyncViewport,
    setViewportDimensions,
    jumpToPeerViewport,
    setSelection,
    toggleSelection,
    selectAll,
    deleteSelected,
    duplicateSelected,
    bringToFront,
    sendToBack,
    bringForward,
    sendBackward,
    updateSelectedStyle,
    commitLocalTransaction,
    previewElementsLive,
    finalizeGestureHistory,
    snapshotElementsMap,
    undo,
    redo,
    updateCursor,
    randomizeMyIdentity,
    clearBoard,
    renameBoard,
    buildExportJSON,
    importFromJSON
  }
}
