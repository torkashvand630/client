import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type {
  BoardNotice,
  BoardObject,
  CardObject,
  ClipboardPayload,
  ConnectorObject,
  FrameObject,
  HistoryAction,
  LiveEventAction,
  RemoteCursor,
  ShapeGroupTool,
  ShapeObject,
  SyncMessage,
  TextAlign,
  ToolType,
  UserProfile,
  ViewportState,
  WhiteboardExportPayload
} from '../types/whiteboard'
import {
  cloneObject,
  generateRandomUser,
  getConnectorPoints,
  getFrameDescendants,
  getObjectWorldBounds,
  nextFrameTitle,
  uid
} from '../utils/geometry'

import {useSimpleWbStore} from "@/room/wb/simpleWbStore.ts";
import {type SimpleWbMessage, simpleWbMessageType} from "@/model/model_pb.ts";
import {type MessageRequest, MessageRequestSchema} from "@/model/messaging_pb.ts";
//import {create} from "@bufbuild/protobuf/dist/esm";
import signalHelper from "@/room/plugins/signalHelper.ts";
import {create} from "@bufbuild/protobuf";
import {useUsersStore} from "@/room/users/usersStore.ts";
import { fx } from '../utils/effects'
import {usePanelStore} from "@/room/panelManager/panelStore.ts";
import {useLayoutMStore} from "@/room/layout/layout.store.ts";
import {viewportService} from "@/room/wb/viewportService.ts";

const STORAGE_KEY = 'miroflow_board_v1'
const CHANNEL_NAME = 'miroflow_collab_channel_v1'
const CLIPBOARD_APP = 'miroflow'
const CLIPBOARD_MAX_OBJECTS = 2000
const PASTE_STEP = 24
const VALID_OBJECT_TYPES = new Set([
  'rectangle', 'ellipse', 'diamond', 'triangle', 'line', 'card', 'frame', 'connector', 'text', 'pen', 'brush'
])

export const useWhiteboardStore = defineStore('whiteboard', () => {
  // 1. User identity (unique per browser tab for realistic multi-tab collaboration!)
  const currentUser = ref<UserProfile>(generateRandomUser())

  // 2. UI Modes & Tooling
  const activeTool = ref<ToolType>('select')
  const lastShapeGroupTool = ref<ShapeGroupTool>('rectangle')
  const readOnly = computed(()=>{
    let b = false;
    if(useLayoutMStore().mainPod.type!='whiteboard') b = true
    if(!useUsersStore().perm.board) b = true
    if(!useSimpleWbStore().manualEdit) b = true
    if(useSimpleWbStore().tmpDisable) b= true
    if (b) {
      selectedIds.value = []
      editingState.value = null
      activeTool.value = 'hand'
    } else {
      activeTool.value = 'select'
    }
    return b
  })
  //ref<boolean>(true)
  const syncViewportEnabled = ref<boolean>(true)
  const isDark = ref<boolean>(true)

  // Default drawing styles for newly created tools (editable directly from PropertyPanel when a tool is selected!)
  const defaultStyle = ref({
    fill: '#e0e7ff',
    headerFill: '#4f46e5',
    stroke: '#4f46e5',
    strokeWidth: 2,
    brushWidth: 8,
    opacity: 1,
    connectorOpacity: 0.5,
    fontSize: 16,
    align: 'center' as TextAlign,
    pointerAtBeginning: false,
    pointerAtEnding: true,
    curved: true,
    dashed: false
  })

  // 3. Viewport state (Infinite Canvas pan & zoom)
  const viewport = ref<ViewportState>({
    x: 0,
    y: 0,
    scale: 1
  })
  const stageSize = ref({ width: 700, height: 700 })

  // 4. Whiteboard Objects & Selection
  const objects = ref<BoardObject[]>([])
  const selectedIds = ref<string[]>([])

  // Inline text/caption/card editing target
  const editingState = ref<{
    objectId: string
    field: 'caption' | 'text' | 'card-title' | 'card-body' | 'frame-title'
  } | null>(null)

  // True while user is actively dragging/transforming objects on canvas (hides PropertyPanel to prevent DOM layout reflows)
  const isInteracting = ref<boolean>(false)

  // 5. Own-changes-only Undo/Redo stacks
  const undoStack = ref<HistoryAction[]>([])
  const redoStack = ref<HistoryAction[]>([])
  // Transaction snapshot buffer (used while dragging/resizing/drawing before mouseup)
  let pendingBeforeSnapshot: Record<string, BoardObject | null> | null = null

  // 6. Collaboration: BroadcastChannel + Remote Cursors
  const remoteCursors = ref<Record<string, RemoteCursor>>({})
  let channel: BroadcastChannel | null = null
  let isApplyingRemoteViewport = false
  let cleanupTimer: number | null = null

  // Computed Maps & Sorted Lists
  const objectsMap = computed(() => {
    const m = new Map<string, BoardObject>()
    for (const o of objects.value) {
      m.set(o.id, o)
    }
    return m
  })

  const sortedObjects = computed(() => {
    return [...objects.value].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
  })

  const selectedObjects = computed(() => {
    return selectedIds.value
      .map((id) => objectsMap.value.get(id))
      .filter((o): o is BoardObject => Boolean(o))
  })

  const canUndo = computed(() => !readOnly.value && undoStack.value.length > 0)
  const canRedo = computed(() => !readOnly.value && redoStack.value.length > 0)

  const activeCollaborators = computed(() => {
    const list: Array<{ id: string; name: string; color: string; isSelf?: boolean }> = [
      { ...currentUser.value, isSelf: true }
    ]
    for (const c of Object.values(remoteCursors.value)) {
      list.push({ id: c.userId, name: c.name, color: c.color })
    }
    return list
  })

  // Theme initialization & toggling
/*  function initTheme() {
    const saved = localStorage.getItem('miroflow_theme')
    if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setDarkMode(true)
    } else {
      setDarkMode(false)
    }
  }

  function setDarkMode(dark: boolean) {
    isDark.value = dark
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('miroflow_theme', dark ? 'dark' : 'light')
  }

  function toggleDarkMode() {
    setDarkMode(!isDark.value)
  }*/

  /*function toggleReadOnly() {
    readOnly.value = !readOnly.value
    if (readOnly.value) {
      selectedIds.value = []
      editingState.value = null
      activeTool.value = 'hand'
    } else {
      activeTool.value = 'select'
    }
  }*/

  function setTool(tool: ToolType) {
    if (readOnly.value && tool !== 'hand' && tool !== 'select') return
    activeTool.value = tool
    if (
      tool === 'rectangle' ||
      tool === 'ellipse' ||
      tool === 'diamond' ||
      tool === 'triangle' ||
      tool === 'line'
    ) {
      lastShapeGroupTool.value = tool
    }
    if (tool !== 'select') {
      editingState.value = null
      selectedIds.value = []
    }
  }

  function getNextZIndex(): number {
    if (objects.value.length === 0) return 1
    return Math.max(...objects.value.map((o) => o.zIndex || 0)) + 1
  }

  function getMinZIndex(): number {
    if (objects.value.length === 0) return 1
    return Math.min(...objects.value.map((o) => o.zIndex || 0)) - 1
  }

  // Persistence to localStorage
  function persistLocal() {
    return;
    try {
      const payload: WhiteboardExportPayload = {
        version: '1.0',
        name: 'MiroFlow Board',
        exportedAt: new Date().toISOString(),
        viewport: viewport.value,
        objects: objects.value
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage quota errors
    }
  }

  // Seed initial starter board so new users immediately see Card, Shapes w/ Captions, and Smart Connectors
  function createStarterObjects(): BoardObject[] {
    const uidAuthor = currentUser.value.id
    const now = Date.now()
    const card1: CardObject = {
      id: 'starter_card_1',
      type: 'card',
      x: 110,
      y: 160,
      width: 250,
      height: 165,
      rotation: 0,
      fill: '#ffffff',
      headerFill: '#4f46e5',
      stroke: '#6366f1',
      strokeWidth: 2,
      opacity: 1,
      title: 'Product Sprint Q4',
      body: 'Double-click title or body to edit.\n• Infinite canvas & minimap\n• Multi-tab BroadcastChannel sync\n• Touch & Smart Connectors',
      titleColor: '#ffffff',
      bodyColor: '#1e293b',
      fontSize: 13,
      cornerRadius: 12,
      zIndex: 1,
      createdBy: uidAuthor,
      updatedAt: now
    }

    const diamond1: ShapeObject = {
      id: 'starter_diamond_1',
      type: 'diamond',
      x: 460,
      y: 175,
      width: 175,
      height: 135,
      rotation: 0,
      fill: '#fef3c7',
      stroke: '#d97706',
      strokeWidth: 2,
      opacity: 1,
      caption: 'Design Review\n(Double-click me)',
      fontSize: 14,
      textColor: '#78350f',
      zIndex: 2,
      createdBy: uidAuthor,
      updatedAt: now
    }

    const rect1: ShapeObject = {
      id: 'starter_rect_1',
      type: 'rectangle',
      x: 740,
      y: 120,
      width: 190,
      height: 100,
      rotation: 0,
      fill: '#dcfce7',
      stroke: '#16a34a',
      strokeWidth: 2,
      opacity: 1,
      cornerRadius: 12,
      caption: 'Ship Live Release 🚀',
      fontSize: 15,
      textColor: '#14532d',
      zIndex: 3,
      createdBy: uidAuthor,
      updatedAt: now
    }

    const ellipse1: ShapeObject = {
      id: 'starter_ellipse_1',
      type: 'ellipse',
      x: 745,
      y: 270,
      width: 185,
      height: 95,
      rotation: 0,
      fill: '#fce7f3',
      stroke: '#db2777',
      strokeWidth: 2,
      opacity: 1,
      caption: 'Iterate UX Metrics',
      fontSize: 14,
      textColor: '#831843',
      zIndex: 4,
      createdBy: uidAuthor,
      updatedAt: now
    }

    const conn1: ConnectorObject = {
      id: 'starter_conn_1',
      type: 'connector',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      fill: '#6366f1',
      stroke: '#6366f1',
      strokeWidth: 2.5,
      opacity: 0.5, // 50% default opacity as required
      fromId: card1.id,
      toId: diamond1.id,
      fromAnchor: 'right',
      toAnchor: 'left',
      startPoint: { x: 360, y: 242 },
      endPoint: { x: 460, y: 242 },
      pointerAtBeginning: false,
      pointerAtEnding: true,
      dashed: false,
      curved: true,
      zIndex: 5,
      createdBy: uidAuthor,
      updatedAt: now
    }

    const conn2: ConnectorObject = {
      id: 'starter_conn_2',
      type: 'connector',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      fill: '#16a34a',
      stroke: '#16a34a',
      strokeWidth: 2.5,
      opacity: 0.5,
      fromId: diamond1.id,
      toId: rect1.id,
      fromAnchor: 'top',
      toAnchor: 'left',
      startPoint: { x: 547, y: 175 },
      endPoint: { x: 740, y: 170 },
      pointerAtBeginning: false,
      pointerAtEnding: true,
      dashed: false,
      curved: true,
      zIndex: 6,
      createdBy: uidAuthor,
      updatedAt: now
    }

    const conn3: ConnectorObject = {
      id: 'starter_conn_3',
      type: 'connector',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      fill: '#db2777',
      stroke: '#db2777',
      strokeWidth: 2.5,
      opacity: 0.5,
      fromId: diamond1.id,
      toId: ellipse1.id,
      fromAnchor: 'bottom',
      toAnchor: 'left',
      startPoint: { x: 547, y: 310 },
      endPoint: { x: 745, y: 317 },
      pointerAtBeginning: true,
      pointerAtEnding: true,
      dashed: true,
      curved: true,
      zIndex: 7,
      createdBy: uidAuthor,
      updatedAt: now
    }

    return [card1, diamond1, rect1, ellipse1, conn1, conn2, conn3]
  }

  // BroadcastChannel Initialization & Sync
  function initCollaboration() {
    objects.value = []
   // return
    //initTheme()

    // Load saved board from localStorage first
    // const raw = localStorage.getItem(STORAGE_KEY)
    // if (raw) {
    //   try {
    //     const parsed = JSON.parse(raw) as WhiteboardExportPayload
    //     if (Array.isArray(parsed.objects) && parsed.objects.length > 0) {
    //       objects.value = parsed.objects
    //     } else {
    //       objects.value = createStarterObjects()
    //       persistLocal()
    //     }
    //   } catch {
    //     objects.value = createStarterObjects()
    //   }
    // } else {
    //   objects.value = createStarterObjects()
    //   persistLocal()
    // }

    // if (typeof BroadcastChannel !== 'undefined') {
    //   channel = new BroadcastChannel(CHANNEL_NAME)
    //   channel.onmessage = (ev: MessageEvent<SyncMessage>) => {
    //     handleRemoteMessage(ev.data)
    //   }
    //
    //   // Announce arrival & request latest board state from active peers
    //   // postSync({
    //   //   type: 'presence:hello',
    //   //   senderId: currentUser.value.id,
    //   //   user: cloneObject(currentUser.value)
    //   // })
    //   // postSync({
    //   //   type: 'board:request-sync',
    //   //   senderId: currentUser.value.id
    //   // })
    // }

   //window.addEventListener('beforeunload', handleUnload)

    // Prune stale remote cursors every 4 seconds
    cleanupTimer = window.setInterval(() => {
      const now = Date.now()
      for (const [uidKey, cur] of Object.entries(remoteCursors.value)) {
        if (now - cur.lastSeen > 12000) {
          delete remoteCursors.value[uidKey]
        }
      }
    }, 4000)
  }

  function handleUnload() {
    // postSync({
    //   type: 'presence:leave',
    //   senderId: currentUser.value.id
    // })
  }

  function destroyCollaboration() {
    //window.removeEventListener('beforeunload', handleUnload)
    if (cleanupTimer) clearInterval(cleanupTimer)
    if (channel) {
      handleUnload()
      channel.close()
      channel = null
    }
  }

  function postSync(msg: SyncMessage) {
    //ggggg
    if(readOnly.value ) return;
    if(msg.type=='board:patch'){
      viewportService.viewportDomChang()
    }
   /* if(msg.type=="presence:cursor")
      return;*/

    //console.error(msg.type)

   // if(useSimpleWbStore().getReadOnly) return;
    let jj = JSON.stringify(msg)
    //signalHelper.sendMessage('simpleWb',jj)
    let mess = {
      type: simpleWbMessageType.basic,
      data: jj,
      sender: useUsersStore().me.id
    } as SimpleWbMessage
    const messQ2 : MessageRequest = create(MessageRequestSchema , {
      message:{
        value : mess,
        case: 'SimpleWbMessage' ,
      }
    })
    // console.log(messQ2)
    signalHelper.send(messQ2)
    //  console.log(payload)
    if (1) return;
    if (!channel) return
    try {
      channel.postMessage(cloneObject(msg))
    } catch {
      // Ignore cloning errors
    }
  }

  function handleRemoteMessage(msg: SyncMessage) {
    if (!msg  ) return
    //console.log(msg)


    switch (msg.type) {
      case 'presence:hello': {
        remoteCursors.value[msg.senderId] = {
          userId: msg.user.id,
          name: msg.user.name,
          color: msg.user.color,
          x: remoteCursors.value[msg.senderId]?.x ?? 200,
          y: remoteCursors.value[msg.senderId]?.y ?? 200,
          tool: 'select',
          lastSeen: Date.now()
        }
        break
      }
      case 'presence:cursor': {
        remoteCursors.value[msg.senderId] = {
          ...msg.cursor,
          lastSeen: Date.now()
        }
        break
      }
      case 'presence:leave': {
        delete remoteCursors.value[msg.senderId]
        break
      }
      /*case 'board:request-sync': {
        // Respond with current objects and our presence
        postSync({
          type: 'presence:hello',
          senderId: currentUser.value.id,
          user: cloneObject(currentUser.value)
        })
        if (objects.value.length > 0) {
          postSync({
            type: 'board:full-sync',
            senderId: currentUser.value.id,
            objects: cloneObject(objects.value)
          })
        }
        break
      }*/
      case 'board:full-sync': {
        // Merge remote objects by updatedAt without destroying local undo stack
       /* const merged = new Map<string, BoardObject>()
        for (const localObj of objects.value) {
          merged.set(localObj.id, localObj)
        }
        for (const remObj of msg.objects) {
          const existing = merged.get(remObj.id)
          if (!existing || remObj.updatedAt >= existing.updatedAt) {
            merged.set(remObj.id, remObj)
          }
        }*/
        //objects.value = Array.from(merged.values())
        objects.value = Array.from(msg.objects)
        //persistLocal()
        break
      }
      case 'board:patch': {
        console.error('hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh')
        console.log(msg)
        const map = new Map<string, BoardObject>()
        for (const o of objects.value) {
          map.set(o.id, o)
        }
        for (const delId of msg.deletes) {
          map.delete(delId)
          if (selectedIds.value.includes(delId)) {
            selectedIds.value = selectedIds.value.filter((id) => id !== delId)
          }
        }
        for (const up of msg.upserts) {
          map.set(up.id, up)
        }
        objects.value = Array.from(map.values())
        //persistLocal()
        break
      }
      //ggggg
      case 'board:live': {

        // Ephemeral real-time streaming event (in-progress draw, drag, resize, rotate, live text edit)
        // Applies directly to reactive canvas state without persisting to localStorage or polluting undo stacks!
        const map = new Map<string, BoardObject>()
        for (const o of objects.value) {
          map.set(o.id, o)
        }
        if (msg.deletes && msg.deletes.length > 0) {
          for (const delId of msg.deletes) {
            map.delete(delId)
            if (selectedIds.value.includes(delId)) {
              selectedIds.value = selectedIds.value.filter((id) => id !== delId)
            }
          }
        }
        for (const liveObj of msg.objects) {
          map.set(liveObj.id, liveObj)
        }
        objects.value = Array.from(map.values())
        break
      }
      case 'laser:point': {
        if (msg.end) {
          fx.endLaserStroke(msg.senderId)
        } else {
          fx.addLaserPoint(msg.senderId, msg.color, msg.x, msg.y)
        }
        break
      }
      case 'viewport:sync': {
        if (syncViewportEnabled.value) {
          isApplyingRemoteViewport = true
          viewport.value = { ...msg.viewport }
          setTimeout(() => {
            isApplyingRemoteViewport = false
          }, 0)
        }
        break
      }
    }
  }

  // Broadcast live ephemeral object updates ('board:live') at ~60fps without writing localStorage
  // Accumulates & merges objects by ID across rapid same-frame calls so multi-selected objects never drop!
  let lastLiveSentAt = 0
  let pendingLiveObjects = new Map<string, BoardObject>()
  let pendingLiveDeletes = new Set<string>()
  let pendingLiveAction: LiveEventAction = 'move'
  let liveFlushTimer: number | null = null

  function flushPendingLiveEvent() {
    if (liveFlushTimer !== null) {
      clearTimeout(liveFlushTimer)
      liveFlushTimer = null
    }
    if (pendingLiveObjects.size === 0 && pendingLiveDeletes.size === 0) return

    lastLiveSentAt = Date.now()
    const objs = Array.from(pendingLiveObjects.values())
    const dels = Array.from(pendingLiveDeletes.values())
    pendingLiveObjects.clear()
    pendingLiveDeletes.clear()
    postSync({
      type: 'board:live',
      senderId: currentUser.value.id,
      action: pendingLiveAction,
      objects: objs,
      deletes: dels.length > 0 ? dels : undefined
    })
    return;

   /* if (!channel) return
    try {
      channel.postMessage({
        type: 'board:live',
        senderId: currentUser.value.id,
        action: pendingLiveAction,
        objects: objs,
        deletes: dels.length > 0 ? dels : undefined
      } satisfies SyncMessage)
    } catch {
      // Fallback if reactive proxy present
      postSync({
        type: 'board:live',
        senderId: currentUser.value.id,
        action: pendingLiveAction,
        objects: objs,
        deletes: dels.length > 0 ? dels : undefined
      })
    }*/
  }

  function broadcastLiveEvent(
    action: LiveEventAction,
    liveObjects: BoardObject[],
    deletes?: string[],
    force = false
  ) {
    pendingLiveAction = action
    for (const o of liveObjects) {
      // Shallow plain copy instead of expensive JSON.parse(JSON.stringify) on every drag frame
      pendingLiveObjects.set(o.id, { ...o })
    }
    if (deletes && deletes.length > 0) {
      for (const d of deletes) {
        pendingLiveDeletes.add(d)
        pendingLiveObjects.delete(d)
      }
    }

    const now = Date.now()
    const elapsed = now - lastLiveSentAt
    if (force || elapsed >= 16) {
      flushPendingLiveEvent()
    } else if (liveFlushTimer === null) {
      liveFlushTimer = window.setTimeout(flushPendingLiveEvent, Math.max(4, 16 - elapsed))
    }
  }

  // Broadcast laser-pointer samples so every tab sees the same fading trail
  let lastLaserSentAt = 0
  function broadcastLaser(worldX: number, worldY: number, end = false) {
    const t = Date.now()
    if (!end && t - lastLaserSentAt < 16) return
    lastLaserSentAt = t
    postSync({
      type: 'laser:point',
      senderId: currentUser.value.id,
      color: currentUser.value.color,
      x: Math.round(worldX * 10) / 10,
      y: Math.round(worldY * 10) / 10,
      end
    })
  }

  // Broadcast live cursor position (throttled naturally by caller or lightweight)
  let lastCursorSentAt = 0
  function broadcastCursor(worldX: number, worldY: number) {
    const now = Date.now()
    if (now - lastCursorSentAt < 28) return
    lastCursorSentAt = now
    postSync({
      type: 'presence:cursor',
      senderId: currentUser.value.id,
      cursor: {
        userId: currentUser.value.id,
        name: currentUser.value.name,
        color: currentUser.value.color,
        x: Math.round(worldX * 10) / 10,
        y: Math.round(worldY * 10) / 10,
        tool: activeTool.value,
        lastSeen: now
      }
    })
  }

  // Update viewport & optionally sync across tabs
  function setViewport(next: ViewportState, shouldBroadcast = true) {

    const clampedScale = Math.min(4, Math.max(0.12, next.scale))
    viewport.value = {
      x: next.x,
      y: next.y,
      scale: clampedScale
    }
    viewportService.viewportDomChang()
    return
    //ggggg
    if (shouldBroadcast && syncViewportEnabled.value && !isApplyingRemoteViewport) {
      postSync({
        type: 'viewport:sync',
        senderId: currentUser.value.id,
        viewport: viewport.value
      })
    }
  }

  function zoomBy(factor: number, centerScreen?: { x: number; y: number }) {
    const oldScale = viewport.value.scale
    const newScale = Math.min(4, Math.max(0.12, oldScale * factor))
    const cx = centerScreen ? centerScreen.x : stageSize.value.width / 2
    const cy = centerScreen ? centerScreen.y : stageSize.value.height / 2

    const mousePointTo = {
      x: (cx - viewport.value.x) / oldScale,
      y: (cy - viewport.value.y) / oldScale
    }

    setViewport({
      scale: newScale,
      x: cx - mousePointTo.x * newScale,
      y: cy - mousePointTo.y * newScale
    })
  }

  function resetViewport() {
    setViewport({ x: 0, y: 0, scale: 1 })
  }

  function fitAllToScreen() {
    //fffff
    const f = useSimpleWbStore().activeFile
    if (objects.value.length === 0 && f.ID==0) {
      resetViewport()
      return
    }

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity

    for (const obj of objects.value) {
      const b = getObjectWorldBounds(obj, objectsMap.value)
      if (b.x < minX) minX = b.x
      if (b.y < minY) minY = b.y
      if (b.x + b.width > maxX) maxX = b.x + b.width
      if (b.y + b.height > maxY) maxY = b.y + b.height
    }
     if(f.ID>0) {
       minX=Math.min(0 , minX)
       minY=Math.min(0 , minY)
       maxX= Math.max(f.width , maxX)
       maxY= Math.max(f.height, maxY)
     }

    if (!isFinite(minX) || !isFinite(minY)) {
      resetViewport()
      return
    }

    const contentW = Math.max(80, maxX - minX)
    const contentH = Math.max(80, maxY - minY)

    // Reserve padding for top toolbar and bottom minimap/HUD
    const padLeft = 0
    const padRight = 0
    const padTop = 0
    const padBottom = 0

    const availW = Math.max(200, stageSize.value.width - padLeft - padRight)
    const availH = Math.max(160, stageSize.value.height - padTop - padBottom)

    const nextScale = Math.min(2, Math.max(0.12, Math.min(availW / contentW, availH / contentH)))
    const worldCenterX = minX + contentW / 2
    const worldCenterY = minY + contentH / 2

    const screenCenterX = padLeft + availW / 2
    const screenCenterY = padTop + availH / 2

    setViewport({
      scale: nextScale,
      x: screenCenterX - worldCenterX * nextScale,
      y: screenCenterY - worldCenterY * nextScale
    })
  }

  // ============================================================================
  // Transaction & Own-Changes-Only History System
  // ============================================================================

  function beginHistoryTransaction(ids: string[]) {
    if (readOnly.value) return
    pendingBeforeSnapshot = {}
    for (const id of ids) {
      const existing = objectsMap.value.get(id)
      pendingBeforeSnapshot[id] = existing ? cloneObject(existing) : null
    }
  }

  function commitHistoryTransaction(ids: string[], label = 'Modify objects') {
    if (readOnly.value || !pendingBeforeSnapshot) return
    const before: Record<string, BoardObject | null> = {}
    const after: Record<string, BoardObject | null> = {}
    const allIds = new Set([...Object.keys(pendingBeforeSnapshot), ...ids])
    let hasDiff = false

    for (const id of allIds) {
      const b = id in pendingBeforeSnapshot ? pendingBeforeSnapshot[id] : null
      const aObj = objectsMap.value.get(id)
      const a = aObj ? cloneObject(aObj) : null
      if (JSON.stringify(b) !== JSON.stringify(a)) {
        before[id] = b
        after[id] = a
        hasDiff = true
      }
    }

    pendingBeforeSnapshot = null
    if (!hasDiff) return

    pushOwnHistory({
      id: uid('hist'),
      userId: currentUser.value.id,
      timestamp: Date.now(),
      label,
      before,
      after
    })
  }

  function pushOwnHistory(action: HistoryAction) {

    undoStack.value.push(action)
    if (undoStack.value.length > 80) {
      undoStack.value.shift()
    }
    redoStack.value = []
  }

  // Direct atomic CRUD with automatic own-history recording & BroadcastChannel patch
  function addObject(obj: BoardObject, recordHistory = true) {
    if (readOnly.value) return
    const copy = cloneObject(obj)
    copy.updatedAt = Date.now()
    objects.value.push(copy)
    //persistLocal()
    console.log(obj)

    postSync({
      type: 'board:patch',
      senderId: currentUser.value.id,
      upserts: [copy],
      deletes: []
    })

    if (recordHistory) {
      pushOwnHistory({
        id: uid('hist'),
        userId: currentUser.value.id,
        timestamp: Date.now(),
        label: `Create ${copy.type}`,
        before: { [copy.id]: null },
        after: { [copy.id]: cloneObject(copy) }
      })
    }
  }

  function updateObject(
    id: string,
    patch: Partial<BoardObject>,
    options: { recordHistory?: boolean; broadcast?: boolean; liveAction?: LiveEventAction } = {}
  ) {
    if (readOnly.value) return
    const { recordHistory = true, broadcast = true, liveAction } = options
    const idx = objects.value.findIndex((o) => o.id === id)
    if (idx === -1) return

    const beforeObj = cloneObject(objects.value[idx])
    const updated = {
      ...beforeObj,
      ...patch,
      id,
      updatedAt: Date.now()
    } as BoardObject

    objects.value[idx] = updated

    if (liveAction) {
      broadcastLiveEvent(liveAction, [updated])
    } else if (broadcast) {
      persistLocal()
      postSync({
        type: 'board:patch',
        senderId: currentUser.value.id,
        upserts: [cloneObject(updated)],
        deletes: []
      })
    }

    if (recordHistory) {
      pushOwnHistory({
        id: uid('hist'),
        userId: currentUser.value.id,
        timestamp: Date.now(),
        label: `Update ${updated.type}`,
        before: { [id]: beforeObj },
        after: { [id]: cloneObject(updated) }
      })
    }
  }

  function updateMultipleObjects(
    patches: Array<{ id: string; patch: Partial<BoardObject> }>,
    options: {
      recordHistory?: boolean
      broadcast?: boolean
      liveAction?: LiveEventAction
      label?: string
    } = {}
  ) {
    if (readOnly.value || patches.length === 0) return
    const { recordHistory = true, broadcast = true, liveAction, label = 'Update objects' } = options

    // Fast O(N + K) path for live 60fps dragging/transforming (no JSON.stringify/parse or O(N*K) findIndex!)
    if (liveAction && !recordHistory) {
      const indexById = new Map<string, number>()
      const arr = objects.value
      for (let i = 0; i < arr.length; i++) {
        indexById.set(arr[i].id, i)
      }

      const now = Date.now()
      const liveUpdated: BoardObject[] = []
      for (let i = 0; i < patches.length; i++) {
        const item = patches[i]
        const idx = indexById.get(item.id)
        if (idx === undefined) continue
        const next = {
          ...arr[idx],
          ...item.patch,
          id: item.id,
          updatedAt: now
        } as BoardObject
        arr[idx] = next
        liveUpdated.push(next)
      }

      if (liveUpdated.length > 0) {
        broadcastLiveEvent(liveAction, liveUpdated)
      }
      return
    }

    const indexById = new Map<string, number>()
    for (let i = 0; i < objects.value.length; i++) {
      indexById.set(objects.value[i].id, i)
    }

    const beforeMap: Record<string, BoardObject | null> = {}
    const afterMap: Record<string, BoardObject | null> = {}
    const upserts: BoardObject[] = []
    const now = Date.now()

    for (const item of patches) {
      const idx = indexById.get(item.id)
      if (idx === undefined) continue
      const prev = recordHistory ? cloneObject(objects.value[idx]) : objects.value[idx]
      const next = {
        ...objects.value[idx],
        ...item.patch,
        id: item.id,
        updatedAt: now
      } as BoardObject
      objects.value[idx] = next
      if (recordHistory) {
        beforeMap[item.id] = prev
        afterMap[item.id] = cloneObject(next)
      }
      upserts.push(cloneObject(next))
    }

    if (upserts.length === 0) return

    if (liveAction) {
      broadcastLiveEvent(liveAction, upserts)
    } else if (broadcast) {
      persistLocal()
      postSync({
        type: 'board:patch',
        senderId: currentUser.value.id,
        upserts,
        deletes: []
      })
    }

    if (recordHistory) {
      pushOwnHistory({
        id: uid('hist'),
        userId: currentUser.value.id,
        timestamp: now,
        label,
        before: beforeMap,
        after: afterMap
      })
    }
  }

  function deleteObjects(ids: string[], recordHistory = true) {
    if (readOnly.value || ids.length === 0) return
    const idSet = new Set(ids)

    // Also detach any smart connectors pointing to deleted objects (preserve connectors or clean references)
    const beforeMap: Record<string, BoardObject | null> = {}
    const afterMap: Record<string, BoardObject | null> = {}
    const upserts: BoardObject[] = []
    const actualDeletes: string[] = []

    for (const obj of objects.value) {
      if (idSet.has(obj.id)) {
        beforeMap[obj.id] = cloneObject(obj)
        afterMap[obj.id] = null
        actualDeletes.push(obj.id)
      }
    }

    if (actualDeletes.length === 0) return

    objects.value = objects.value.filter((o) => !idSet.has(o.id))

    // Clean dangling connector references
    objects.value = objects.value.map((o) => {
      if (o.type === 'connector') {
        const detachFrom = o.fromId && idSet.has(o.fromId)
        const detachTo = o.toId && idSet.has(o.toId)
        if (detachFrom || detachTo) {
          beforeMap[o.id] = cloneObject(o)
          const updatedConn: ConnectorObject = {
            ...o,
            fromId: detachFrom ? null : o.fromId,
            toId: detachTo ? null : o.toId,
            updatedAt: Date.now()
          }
          afterMap[o.id] = cloneObject(updatedConn)
          upserts.push(cloneObject(updatedConn))
          return updatedConn
        }
      }
      return o
    })

    selectedIds.value = selectedIds.value.filter((id) => !idSet.has(id))
    if (editingState.value && idSet.has(editingState.value.objectId)) {
      editingState.value = null
    }

    persistLocal()
    postSync({
      type: 'board:patch',
      senderId: currentUser.value.id,
      upserts,
      deletes: actualDeletes
    })

    if (recordHistory) {
      pushOwnHistory({
        id: uid('hist'),
        userId: currentUser.value.id,
        timestamp: Date.now(),
        label: 'Delete objects',
        before: beforeMap,
        after: afterMap
      })
    }
  }

  // ==========================================================================
  // Frames
  // ==========================================================================
  function makeFrame(x: number, y: number, width: number, height: number, title?: string): FrameObject {
    return {
      id: uid('frame'),
      type: 'frame',
      x,
      y,
      width,
      height,
      rotation: 0,
      fill:'transparent',// isDark.value ? '#1e293b' : '#ffffff',
      stroke: isDark.value ? '#64748b' : '#94a3b8',
      strokeWidth: 1.5,
      opacity: 1,
      title: title ?? nextFrameTitle(objects.value),
      cornerRadius: 6,
      zIndex: getNextZIndex(),
      createdBy: currentUser.value.id,
      updatedAt: Date.now()
    }
  }

  /** Wrap the current selection in a new frame sized to fit it. */
  function frameSelection() {
    if (readOnly.value) return
    const sel = selectedObjects.value
    if (sel.length === 0) {
      notify({ title: 'Nothing selected', description: 'Select objects to wrap in a frame.', color: 'info' })
      return
    }
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const o of sel) {
      const b = getObjectWorldBounds(o, objectsMap.value)
      minX = Math.min(minX, b.x)
      minY = Math.min(minY, b.y)
      maxX = Math.max(maxX, b.x + b.width)
      maxY = Math.max(maxY, b.y + b.height)
    }
    if (!Number.isFinite(minX)) return
    const pad = 40
    const w = Math.max(160, maxX - minX + pad * 2)
    const h = Math.max(120, maxY - minY + pad * 2)
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2
    const frame = makeFrame(cx - w / 2, cy - h / 2, w, h)
    //frame.fill='red'
    addObject(frame, true)
    if (activeTool.value !== 'select') setTool('select')
    selectedIds.value = [frame.id]
    notify({
      title: 'Frame created',
      description: `${sel.length} object${sel.length === 1 ? '' : 's'} wrapped in "${frame.title}".`,
      color: 'success'
    })
  }

  /** Pan/zoom so an object (e.g. a frame) fills the screen. */
  function zoomToObject(id: string) {
    const o = objectsMap.value.get(id)
    if (!o) return
    const b = getObjectWorldBounds(o, objectsMap.value)
    const titleExtra = o.type === 'frame' ? 36 : 0
    const top = b.y - titleExtra
    const contentW = Math.max(80, b.width)
    const contentH = Math.max(80, b.height + titleExtra)
    const padX = 64
    const padTop = 96
    const padBottom = 72
    const availW = Math.max(200, stageSize.value.width - padX * 2)
    const availH = Math.max(160, stageSize.value.height - padTop - padBottom)
    const nextScale = Math.min(2, Math.max(0.12, Math.min(availW / contentW, availH / contentH)))
    const cx = b.x + contentW / 2
    const cy = top + contentH / 2
    setViewport({
      scale: nextScale,
      x: padX + availW / 2 - cx * nextScale,
      y: padTop + availH / 2 - cy * nextScale
    })
  }

  // ==========================================================================
  // Clipboard: copy / cut / paste (system clipboard as JSON text + in-memory fallback)
  // ==========================================================================
  const notice = ref<BoardNotice | null>(null)
  let noticeSeq = 0
  function notify(n: Omit<BoardNotice, 'id'>) {
    notice.value = { ...n, id: ++noticeSeq }
  }

  let internalClipboard: ClipboardPayload | null = null
  let lastPointerWorld: { x: number; y: number } | null = null
  let lastPasteKey = 0
  let pasteRepeat = 0

  // Updated by the canvas on pointer move (plain variable: no reactivity cost)
  function setPointerWorld(x: number, y: number) {
    lastPointerWorld = { x, y }
  }

  function viewportCenterWorld() {
    const vp = viewport.value
    return {
      x: (stageSize.value.width / 2 - vp.x) / vp.scale,
      y: (stageSize.value.height / 2 - vp.y) / vp.scale
    }
  }

  function buildClipboardPayload(): ClipboardPayload | null {
    const selected = selectedObjects.value
    if (selected.length === 0) return null
    const map = objectsMap.value
    // A copied frame carries everything inside it (recursively through nested frames)
    const inside = getFrameDescendants(selectedIds.value, objects.value, map)
    const ids = new Set([...selected, ...inside].map((o) => o.id))

    // Connectors that link two copied objects travel with them
    const implicit = objects.value.filter(
      (o) =>
        o.type === 'connector' &&
        !ids.has(o.id) &&
        o.fromId &&
        o.toId &&
        ids.has(o.fromId) &&
        ids.has(o.toId)
    )
    const all = [...selected, ...inside, ...implicit].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))

    const out = all.map((o) => {
      const c = cloneObject(o)
      if (c.type === 'connector') {
        // Freeze live endpoints so a connector whose shape was not copied keeps its geometry
        const pts = getConnectorPoints(c, map)
        if (pts.length >= 4) {
          c.startPoint = { x: pts[0], y: pts[1] }
          c.endPoint = { x: pts[pts.length - 2], y: pts[pts.length - 1] }
        }
        if (!(c.fromId && ids.has(c.fromId))) c.fromId = null
        if (!(c.toId && ids.has(c.toId))) c.toId = null
      }
      return c
    })

    return { app: CLIPBOARD_APP, kind: 'objects', version: 1, copiedAt: Date.now(), objects: out }
  }

  function isPoint(p: any): p is { x: number; y: number } {
    return Boolean(p) && Number.isFinite(p.x) && Number.isFinite(p.y)
  }

  /** Validate untrusted clipboard data; returns null when nothing usable is inside. */
  function sanitizeClipboardObjects(raw: unknown): BoardObject[] | null {
    if (!Array.isArray(raw) || raw.length === 0 || raw.length > CLIPBOARD_MAX_OBJECTS) return null
    const out: BoardObject[] = []
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue
      const o = item as any
      if (!VALID_OBJECT_TYPES.has(o.type)) continue
      if (o.type === 'connector') {
        if (!isPoint(o.startPoint) || !isPoint(o.endPoint)) continue
      } else if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) {
        continue
      }
      if ((o.type === 'line' || o.type === 'pen' || o.type === 'brush') && !Array.isArray(o.points)) continue
      const c = cloneObject(o)
      if (c.type === 'connector') {
        c.x = Number.isFinite(c.x) ? c.x : 0
        c.y = Number.isFinite(c.y) ? c.y : 0
      }
      if (c.type === 'frame') {
        c.title = typeof c.title === 'string' ? c.title.slice(0, 200) : 'Frame'
        c.rotation = 0
      }
      c.width = Number.isFinite(c.width) ? c.width : 100
      c.height = Number.isFinite(c.height) ? c.height : 60
      c.rotation = Number.isFinite(c.rotation) ? c.rotation : 0
      c.opacity = Number.isFinite(c.opacity) ? c.opacity : 1
      c.strokeWidth = Number.isFinite(c.strokeWidth) ? c.strokeWidth : 2
      c.fill = typeof c.fill === 'string' ? c.fill : 'green'
      c.stroke = typeof c.stroke === 'string' ? c.stroke : '#4f46e5'
      c.zIndex = Number.isFinite(c.zIndex) ? c.zIndex : out.length + 1
      out.push(c)
    }
    return out.length > 0 ? out : null
  }

  function parseClipboardText(text: string): BoardObject[] | null {
    const t = text.trim()
    if (!t.startsWith('{')) return null
    try {
      const parsed = JSON.parse(t)
      if (parsed?.app !== CLIPBOARD_APP || parsed?.kind !== 'objects') return null
      return sanitizeClipboardObjects(parsed.objects)
    } catch {
      return null
    }
  }

  /**
   * Copy the current selection. Returns the clipboard text to hand to the system clipboard
   * (used directly by the native 'copy' / 'cut' events), or null when nothing is selected.
   */
  function prepareCopy(): string | null {
    const payload = buildClipboardPayload()
    if (!payload) return null
    internalClipboard = payload
    return JSON.stringify(payload)
  }

  function cutSelected(): string | null {
    if (readOnly.value) return null
    const text = prepareCopy()
    if (!text || !internalClipboard) return null
    // Remove everything that was copied (frame contents + linking connectors included),
    // otherwise cutting a frame would leave its contents behind and duplicate them on paste.
    const ids = internalClipboard.objects.map((o) => o.id)
    selectedIds.value = []
    deleteObjects(ids, true)
    return text
  }

  /** Paste already-validated objects as brand-new objects centred on `anchor`. */
  function pasteObjects(source: BoardObject[], anchor: { x: number; y: number }, key = 0): number {
    if (readOnly.value || source.length === 0) return 0

    // Repeated pastes of the same clipboard cascade instead of stacking exactly
    if (key && key === lastPasteKey) pasteRepeat++
    else pasteRepeat = 0
    lastPasteKey = key
    const cascade = pasteRepeat * PASTE_STEP

    // Bounding box of everything being pasted
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const o of source) {
      if (o.type === 'connector') {
        for (const p of [o.startPoint, o.endPoint]) {
          minX = Math.min(minX, p.x)
          minY = Math.min(minY, p.y)
          maxX = Math.max(maxX, p.x)
          maxY = Math.max(maxY, p.y)
        }
      } else {
        const b = getObjectWorldBounds(o)
        minX = Math.min(minX, b.x)
        minY = Math.min(minY, b.y)
        maxX = Math.max(maxX, b.x + b.width)
        maxY = Math.max(maxY, b.y + b.height)
      }
    }
    if (!Number.isFinite(minX)) return 0
    const dx = anchor.x - (minX + maxX) / 2 + cascade
    const dy = anchor.y - (minY + maxY) / 2 + cascade

    const idMap = new Map<string, string>()
    for (const o of source) idMap.set(o.id, uid(o.type))

    const baseZ = getNextZIndex()
    const ordered = [...source].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
    const created: BoardObject[] = []
    const beforeMap: Record<string, BoardObject | null> = {}
    const afterMap: Record<string, BoardObject | null> = {}

    ordered.forEach((o, i) => {
      const copy = cloneObject(o)
      copy.id = idMap.get(o.id)!
      copy.createdBy = currentUser.value.id
      copy.updatedAt = Date.now()
      copy.zIndex = baseZ + i
      if (copy.type === 'connector') {
        copy.fromId = copy.fromId && idMap.has(copy.fromId) ? idMap.get(copy.fromId)! : null
        copy.toId = copy.toId && idMap.has(copy.toId) ? idMap.get(copy.toId)! : null
        copy.startPoint = { x: copy.startPoint.x + dx, y: copy.startPoint.y + dy }
        copy.endPoint = { x: copy.endPoint.x + dx, y: copy.endPoint.y + dy }
      } else {
        copy.x += dx
        copy.y += dy
      }
      objects.value.push(copy)
      created.push(copy)
      beforeMap[copy.id] = null
      afterMap[copy.id] = cloneObject(copy)
    })

    if (activeTool.value !== 'select') setTool('select') // clears selection, so select afterwards
    editingState.value = null
    selectedIds.value = created.map((c) => c.id)
    persistLocal()
    postSync({
      type: 'board:patch',
      senderId: currentUser.value.id,
      upserts: created.map((c) => cloneObject(c)),
      deletes: []
    })
    pushOwnHistory({
      id: uid('hist'),
      userId: currentUser.value.id,
      timestamp: Date.now(),
      label: 'Paste',
      before: beforeMap,
      after: afterMap
    })
    return created.length
  }

  function pasteTextAsObject(text: string, anchor: { x: number; y: number }): number {
    const clean = text.replace(/\r\n?/g, '\n').slice(0, 5000)
    const fontSize = defaultStyle.value.fontSize || 20
    const lines = clean.split('\n')
    const width = 320
    const wrapped = lines.reduce(
      (n, l) => n + Math.max(1, Math.ceil((l.length * fontSize * 0.55) / width)),
      0
    )
    const height = Math.max(40, Math.round(wrapped * fontSize * 1.3 + 8))
    const fill =
      defaultStyle.value.fill &&
      defaultStyle.value.fill !== 'transparent' &&
      defaultStyle.value.fill !== '#e0e7ff'
        ? defaultStyle.value.fill
        : isDark.value
          ? 'green'
          : 'green'
    const obj: BoardObject = {
      id: uid('text'),
      type: 'text',
      x: anchor.x - width / 2,
      y: anchor.y - height / 2,
      width,
      height,
      rotation: 0,
      fill,
      stroke: 'blue',
      strokeWidth: 0,
      opacity: defaultStyle.value.opacity ?? 1,
      text: clean,
      fontSize,
      fontFamily: 'Inter, system-ui, sans-serif',
      align: 'left',
      zIndex: getNextZIndex(),
      createdBy: currentUser.value.id,
      updatedAt: Date.now()
    } as BoardObject
    addObject(obj, true)
    if (activeTool.value !== 'select') setTool('select')
    selectedIds.value = [obj.id]
    return 1
  }

  /**
   * Paste whatever is in the clipboard text. MiroFlow objects are re-created (new ids, connectors
   * re-linked); any other plain text becomes a Text object. `anchor` defaults to the last pointer
   * position on the canvas, or the viewport centre.
   */
  function pasteText(
    text: string,
    options: { anchor?: { x: number; y: number }; hasImage?: boolean } = {}
  ): boolean {
    if (readOnly.value) {
      notify({ title: 'View mode', description: 'Switch to Edit mode to paste.', color: 'info' })
      return false
    }
    let anchor = options.anchor
    if (!anchor) {
      const vp = viewport.value
      const p = lastPointerWorld
      const onScreen =
        p &&
        p.x * vp.scale + vp.x >= 0 &&
        p.y * vp.scale + vp.y >= 0 &&
        p.x * vp.scale + vp.x <= stageSize.value.width &&
        p.y * vp.scale + vp.y <= stageSize.value.height
      anchor = onScreen && p ? p : viewportCenterWorld()
    }

    const objs = parseClipboardText(text)
    if (objs) {
      const n = pasteObjects(objs, anchor, hashKey(text))
      notify({ title: 'Pasted', description: `${n} object${n === 1 ? '' : 's'} added.`, color: 'success' })
      return n > 0
    }
    if (text.trim().length > 0) {
      pasteTextAsObject(text, anchor)
      notify({ title: 'Pasted text', description: 'Added as a Text object.', color: 'success' })
      return true
    }
    notify({
      title: 'Nothing to paste',
      description: options.hasImage
        ? 'Images in the clipboard are not supported yet.'
        : 'The clipboard has no text or board objects.',
      color: 'info'
    })
    return false
  }

  function hashKey(text: string): number {
    let h = 0
    for (let i = 0; i < Math.min(text.length, 4000); i++) h = (h * 31 + text.charCodeAt(i)) | 0
    return h || 1
  }

  // ----- Button-driven (async Clipboard API) variants; the keyboard path uses native events -----
  async function writeSystemClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }

  async function copySelectionToClipboard() {
    const text = prepareCopy()
    if (!text) {
      notify({ title: 'Nothing selected', description: 'Select objects first.', color: 'info' })
      return
    }
    const n = internalClipboard?.objects.length ?? 0
    const ok = await writeSystemClipboard(text)
    notify({
      title: 'Copied',
      description: ok
        ? `${n} object${n === 1 ? '' : 's'} copied to clipboard.`
        : `${n} object${n === 1 ? '' : 's'} copied (in-app only: browser blocked system clipboard).`,
      color: 'success'
    })
  }

  async function cutSelectionToClipboard() {
    if (readOnly.value) return
    const text = cutSelected()
    if (!text) {
      notify({ title: 'Nothing selected', description: 'Select objects first.', color: 'info' })
      return
    }
    await writeSystemClipboard(text)
    notify({ title: 'Cut', description: 'Objects moved to clipboard.', color: 'success' })
  }

  async function pasteFromClipboard() {
    let text = ''
    try {
      text = await navigator.clipboard.readText()
    } catch {
      // Permission denied / unsupported: fall back to the in-app clipboard
      if (internalClipboard) text = JSON.stringify(internalClipboard)
    }
    if (!text && internalClipboard) text = JSON.stringify(internalClipboard)
    pasteText(text, { anchor: viewportCenterWorld() })
  }

  function duplicateSelected() {
    if (readOnly.value || selectedObjects.value.length === 0) return
    // A duplicated frame carries its contents (and the connectors between the copied objects)
    const roots = selectedObjects.value
    const rootIdSet = new Set(roots.map((o) => o.id))
    const inside = getFrameDescendants(selectedIds.value, objects.value, objectsMap.value)
    const movedIds = new Set([...roots, ...inside].map((o) => o.id))
    const linking = objects.value.filter(
      (o) =>
        o.type === 'connector' &&
        !movedIds.has(o.id) &&
        o.fromId &&
        o.toId &&
        movedIds.has(o.fromId) &&
        movedIds.has(o.toId)
    )
    const toCopy = [...roots, ...inside, ...linking].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))

    const idMap = new Map<string, string>()
    for (const obj of toCopy) {
      idMap.set(obj.id, uid(obj.type))
    }

    const created: BoardObject[] = []
    const beforeMap: Record<string, BoardObject | null> = {}
    const afterMap: Record<string, BoardObject | null> = {}

    for (const obj of toCopy) {
      const newId = idMap.get(obj.id)!
      const copy = cloneObject(obj)
      copy.id = newId
      copy.createdBy = currentUser.value.id
      copy.updatedAt = Date.now()
      copy.zIndex = getNextZIndex() + created.length

      if (copy.type === 'connector') {
        copy.fromId = copy.fromId && idMap.has(copy.fromId) ? idMap.get(copy.fromId)! : null
        copy.toId = copy.toId && idMap.has(copy.toId) ? idMap.get(copy.toId)! : null
        copy.startPoint = { x: copy.startPoint.x + 28, y: copy.startPoint.y + 28 }
        copy.endPoint = { x: copy.endPoint.x + 28, y: copy.endPoint.y + 28 }
      } else {
        copy.x += 28
        copy.y += 28
      }

      objects.value.push(copy)
      created.push(copy)
      beforeMap[newId] = null
      afterMap[newId] = cloneObject(copy)
    }

    const rootCopyIds = new Set([...rootIdSet].map((id) => idMap.get(id)!))
    selectedIds.value = created.filter((c) => rootCopyIds.has(c.id)).map((c) => c.id)
    persistLocal()
    postSync({
      type: 'board:patch',
      senderId: currentUser.value.id,
      upserts: created.map((c) => cloneObject(c)),
      deletes: []
    })

    pushOwnHistory({
      id: uid('hist'),
      userId: currentUser.value.id,
      timestamp: Date.now(),
      label: 'Duplicate selection',
      before: beforeMap,
      after: afterMap
    })
  }

  // Z-Order operations
  function bringToFront(ids = selectedIds.value) {
    if (readOnly.value || ids.length === 0) return
    let topZ = getNextZIndex()
    const patches = ids.map((id) => ({ id, patch: { zIndex: topZ++ } }))
    updateMultipleObjects(patches, { label: 'Bring to front' })
  }

  function sendToBack(ids = selectedIds.value) {
    if (readOnly.value || ids.length === 0) return
    let bottomZ = getMinZIndex() - ids.length
    const patches = ids.map((id) => ({ id, patch: { zIndex: bottomZ++ } }))
    updateMultipleObjects(patches, { label: 'Send to back' })
  }

  function bringForward(ids = selectedIds.value) {
    if (readOnly.value || ids.length === 0) return
    const patches = ids
      .map((id) => {
        const o = objectsMap.value.get(id)
        return o ? { id, patch: { zIndex: (o.zIndex || 0) + 1 } } : null
      })
      .filter((x): x is { id: string; patch: { zIndex: number } } => Boolean(x))
    updateMultipleObjects(patches, { label: 'Bring forward' })
  }

  function sendBackward(ids = selectedIds.value) {
    if (readOnly.value || ids.length === 0) return
    const patches = ids
      .map((id) => {
        const o = objectsMap.value.get(id)
        return o ? { id, patch: { zIndex: (o.zIndex || 0) - 1 } } : null
      })
      .filter((x): x is { id: string; patch: { zIndex: number } } => Boolean(x))
    updateMultipleObjects(patches, { label: 'Send backward' })
  }

  // Undo / Redo ONLY own changes (preserves remote users' objects untouched)
  function applyHistoryMap(stateMap: Record<string, BoardObject | null>) {
    const map = new Map<string, BoardObject>()
    for (const o of objects.value) {
      map.set(o.id, o)
    }

    const upserts: BoardObject[] = []
    const deletes: string[] = []

    for (const [objId, targetVal] of Object.entries(stateMap)) {
      if (targetVal === null) {
        map.delete(objId)
        deletes.push(objId)
      } else {
        const restored = { ...cloneObject(targetVal), updatedAt: Date.now() }
        map.set(objId, restored)
        upserts.push(cloneObject(restored))
      }
    }

    objects.value = Array.from(map.values())
    selectedIds.value = selectedIds.value.filter((id) => map.has(id))
    persistLocal()
    postSync({
      type: 'board:patch',
      senderId: currentUser.value.id,
      upserts,
      deletes
    })
  }

  function undo() {
    if (!canUndo.value) return
    const action = undoStack.value.pop()!
    if (action.userId !== currentUser.value.id) return
    applyHistoryMap(action.before)
    redoStack.value.push(action)
  }

  function redo() {
    if (!canRedo.value) return
    const action = redoStack.value.pop()!
    if (action.userId !== currentUser.value.id) return
    applyHistoryMap(action.after)
    undoStack.value.push(action)
  }

  function clearBoard() {
    if (readOnly.value || objects.value.length === 0) return
    deleteObjects(objects.value.map((o) => o.id))
  }

  // JSON Export & Import
  function exportToJsonString(): string {
    const payload: WhiteboardExportPayload = {
      version: '1.0',
      name: 'MiroFlow Whiteboard',
      exportedAt: new Date().toISOString(),
      viewport: cloneObject(viewport.value),
      objects: cloneObject(sortedObjects.value)
    }
    return JSON.stringify(payload, null, 2)
  }

  function importFromJsonString(jsonText: string): { ok: boolean; count: number; error?: string } {
    if (readOnly.value) {
      return { ok: false, count: 0, error: 'Cannot import while in View (Read-Only) mode.' }
    }
    try {
      const parsed = JSON.parse(jsonText)
      const incomingObjects: BoardObject[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.objects)
          ? parsed.objects
          : []

      if (!Array.isArray(incomingObjects)) {
        return { ok: false, count: 0, error: 'Invalid whiteboard JSON format.' }
      }

      const beforeMap: Record<string, BoardObject | null> = {}
      const afterMap: Record<string, BoardObject | null> = {}
      const oldIds = objects.value.map((o) => o.id)

      for (const old of objects.value) {
        beforeMap[old.id] = cloneObject(old)
        afterMap[old.id] = null
      }

      const sanitized = incomingObjects.map((o, idx) => {
        const clean = cloneObject(o)
        if (!clean.id) clean.id = uid(clean.type || 'obj')
        clean.updatedAt = Date.now()
        clean.zIndex = typeof clean.zIndex === 'number' ? clean.zIndex : idx + 1
        beforeMap[clean.id] = beforeMap[clean.id] ?? null
        afterMap[clean.id] = cloneObject(clean)
        return clean
      })

      objects.value = sanitized
      selectedIds.value = []

      if (parsed?.viewport && typeof parsed.viewport.scale === 'number') {
        setViewport(parsed.viewport)
      }

      persistLocal()
      const newIdSet = new Set(sanitized.map((s) => s.id))
      const removedIds = oldIds.filter((id) => !newIdSet.has(id))

      postSync({
        type: 'board:patch',
        senderId: currentUser.value.id,
        upserts: cloneObject(sanitized),
        deletes: removedIds
      })

      pushOwnHistory({
        id: uid('hist'),
        userId: currentUser.value.id,
        timestamp: Date.now(),
        label: 'Import JSON board',
        before: beforeMap,
        after: afterMap
      })

      return { ok: true, count: sanitized.length }
    } catch (err: any) {
      return { ok: false, count: 0, error: err?.message || 'Failed to parse JSON file.' }
    }
  }

  function regenerateIdentity() {
    const next = generateRandomUser()
    currentUser.value = {
      id: useUsersStore().me.id,// currentUser.value.id, // keep session id so own undo stack stays linked
      name: next.name,
      color: next.color
    }
    postSync({
      type: 'presence:hello',
      senderId: currentUser.value.id,
      user: cloneObject(currentUser.value)
    })
  }

  // Watch syncViewport toggle: when turned on, push current viewport to peers
  watch(syncViewportEnabled, (enabled) => {
    if (enabled) {
      postSync({
        type: 'viewport:sync',
        senderId: currentUser.value.id,
        viewport: viewport.value
      })
    }
  })

  return {
    currentUser,
    activeTool,
    lastShapeGroupTool,
    readOnly,
    syncViewportEnabled,
    isDark,
    defaultStyle,
    viewport,
    stageSize,
    objects,
    objectsMap,
    sortedObjects,
    selectedIds,
    selectedObjects,
    editingState,
    isInteracting,
    undoStack,
    redoStack,
    canUndo,
    canRedo,
    remoteCursors,
    activeCollaborators,

    initCollaboration,
    destroyCollaboration,
    // setDarkMode,
    // toggleDarkMode,
    //toggleReadOnly,
    setTool,
    setViewport,
    zoomBy,
    resetViewport,
    fitAllToScreen,
    broadcastCursor,
    broadcastLiveEvent,
    broadcastLaser,
    postSync,
    getNextZIndex,
    beginHistoryTransaction,
    commitHistoryTransaction,
    addObject,
    updateObject,
    updateMultipleObjects,
    deleteObjects,
    duplicateSelected,
    makeFrame,
    frameSelection,
    zoomToObject,
    notice,
    notify,
    setPointerWorld,
    prepareCopy,
    cutSelected,
    pasteText,
    pasteObjects,
    copySelectionToClipboard,
    cutSelectionToClipboard,
    pasteFromClipboard,
    bringToFront,
    sendToBack,
    bringForward,
    sendBackward,
    undo,
    redo,
    clearBoard,
    exportToJsonString,
    importFromJsonString,
    regenerateIdentity,
    handleRemoteMessage
  }
})
