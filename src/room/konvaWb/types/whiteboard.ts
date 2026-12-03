export type ToolType =
  | 'select'
  | 'hand'
  | 'card'
  | 'line'
  | 'triangle'
  | 'rectangle'
  | 'ellipse'
  | 'diamond'
  | 'text'
  | 'pen'
  | 'brush'
  | 'smart-connector'
  | 'eraser'

export type ElementType =
  | 'card'
  | 'line'
  | 'triangle'
  | 'rectangle'
  | 'ellipse'
  | 'diamond'
  | 'text'
  | 'pen'
  | 'brush'
  | 'smart-connector'

export type ConnectorAnchorSide = 'top' | 'right' | 'bottom' | 'left' | 'auto'

export type ConnectorRouteType = 'orthogonal' | 'curved' | 'straight'

export interface BaseElement {
  id: string
  type: ElementType
  x: number
  y: number
  rotation: number
  scaleX: number
  scaleY: number
  stroke: string
  strokeWidth: number
  fill: string
  opacity: number
  zIndex: number
  updatedAt: number
  createdBy: string
  updatedBy: string
}

export interface BoxElement extends BaseElement {
  type: 'rectangle' | 'ellipse' | 'diamond' | 'triangle'
  width: number
  height: number
  cornerRadius?: number
  caption?: string
  captionColor?: string
  fontSize?: number
  fontFamily?: string
  align?: 'left' | 'center' | 'right'
}

export interface CardElement extends BaseElement {
  type: 'card'
  width: number
  height: number
  cornerRadius?: number
  title: string
  body: string
  textColor?: string
  fontSize?: number
  fontFamily?: string
  align?: 'left' | 'center' | 'right'
}

export interface LineElement extends BaseElement {
  type: 'line'
  points: number[] // [x1, y1, x2, y2] relative to x, y
}

export interface TextElement extends BaseElement {
  type: 'text'
  text: string
  fontSize: number
  fontFamily: string
  width: number
  height: number
  align: 'left' | 'center' | 'right'
}

export interface StrokeElement extends BaseElement {
  type: 'pen' | 'brush'
  points: number[]
  tension: number
}

export interface SmartConnectorElement extends BaseElement {
  type: 'smart-connector'
  points: number[] // Routed polyline/curve points relative to x, y
  startBindingId?: string | null
  endBindingId?: string | null
  startAnchor?: ConnectorAnchorSide | null
  endAnchor?: ConnectorAnchorSide | null
  routeType: ConnectorRouteType
  pointerLength: number
  pointerWidth: number
  startArrowhead?: boolean
  endArrowhead?: boolean
  dashed?: boolean
}

export type WhiteboardElement =
  | BoxElement
  | CardElement
  | LineElement
  | TextElement
  | StrokeElement
  | SmartConnectorElement

export interface UserPresence {
  id: string
  name: string
  color: string
  cursorX: number | null
  cursorY: number | null
  activeTool: ToolType
  selectedIds: string[]
  isReadOnly?: boolean
  syncViewport?: boolean
  viewport?: ViewportState
  viewportCenter?: { x: number; y: number }
  lastSeen: number
}

export interface ViewportState {
  x: number
  y: number
  scale: number
}

export interface ViewportSyncPayload {
  x: number
  y: number
  scale: number
  centerX: number
  centerY: number
}

export interface ElementDiff {
  id: string
  before: WhiteboardElement | null // null means created in this action
  after: WhiteboardElement | null  // null means deleted in this action
}

export interface HistoryEntry {
  id: string
  timestamp: number
  label: string
  diffs: ElementDiff[]
}

export interface WhiteboardExportData {
  version: '1.0'
  app: 'MiroFlow Whiteboard'
  exportedAt: string
  boardName: string
  viewport: ViewportState
  elements: WhiteboardElement[]
}

export type SyncMessage =
  | {
      type: 'presence'
      senderId: string
      presence: UserPresence
    }
  | {
      type: 'hello'
      senderId: string
      presence: UserPresence
    }
  | {
      type: 'leave'
      senderId: string
    }
  | {
      type: 'full-state'
      senderId: string
      boardName: string
      elements: WhiteboardElement[]
    }
  | {
      type: 'ops'
      senderId: string
      upserts: WhiteboardElement[]
      deletes: string[]
    }
  | {
      type: 'board-rename'
      senderId: string
      boardName: string
    }
  | {
      type: 'board-replace'
      senderId: string
      boardName: string
      elements: WhiteboardElement[]
    }
  | {
      type: 'viewport-sync'
      senderId: string
      senderName: string
      viewport: ViewportSyncPayload
    }
