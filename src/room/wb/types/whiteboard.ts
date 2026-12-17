export type ToolType =
  | 'select'
  | 'hand'
  | 'rectangle'
  | 'ellipse'
  | 'diamond'
  | 'triangle'
  | 'line'
  | 'card'
  | 'frame'
  | 'connector'
  | 'text'
  | 'pen'
  | 'brush'
  | 'eraser'
  | 'laser'

export type ShapeGroupTool = 'rectangle' | 'ellipse' | 'diamond' | 'triangle' | 'line'

export type AnchorSide = 'top' | 'right' | 'bottom' | 'left' | 'center'

export interface BaseBoardObject {
  id: string
  type:
    | 'rectangle'
    | 'ellipse'
    | 'diamond'
    | 'triangle'
    | 'line'
    | 'card'
    | 'frame'
    | 'connector'
    | 'text'
    | 'pen'
    | 'brush'
  x: number
  y: number
  width: number
  height: number
  rotation: number
  fill: string
  stroke: string
  strokeWidth: number
  opacity: number
  zIndex: number
  createdBy: string
  updatedAt: number
  //brushWidth: number
}

export type TextAlign = 'left' | 'center' | 'right'

export interface ShapeObject extends BaseBoardObject {
  type: 'rectangle' | 'ellipse' | 'diamond' | 'triangle'
  caption: string
  fontSize: number
  textColor: string
  align?: TextAlign
  cornerRadius?: number
}

export interface LineObject extends BaseBoardObject {
  type: 'line'
  points: number[] // [x1, y1, x2, y2] relative to x, y
}

/**
 * Frame: a titled container. It has no stored children - membership is geometric
 * (an object belongs to a frame when its centre lies inside the frame), so dropping an
 * object into a frame adds it and dragging the frame moves everything inside.
 */
export interface FrameObject extends BaseBoardObject {
  type: 'frame'
  title: string
  cornerRadius?: number
}

export interface CardObject extends BaseBoardObject {
  type: 'card'
  title: string
  body: string
  headerFill: string
  titleColor: string
  bodyColor: string
  fontSize: number
  align?: TextAlign
  cornerRadius: number
}

export interface TextObject extends BaseBoardObject {
  type: 'text'
  text: string
  fontSize: number
  fontFamily: string
  align: TextAlign
}

export interface FreehandObject extends BaseBoardObject {
  type: 'pen' | 'brush'
  points: number[] // flat array relative to x,y
  tension: number

}

export interface ConnectorObject extends BaseBoardObject {
  type: 'connector'
  fromId: string | null
  toId: string | null
  fromAnchor: AnchorSide
  toAnchor: AnchorSide
  // Fallback world coordinates when an endpoint is unattached
  startPoint: { x: number; y: number }
  endPoint: { x: number; y: number }
  pointerAtBeginning: boolean
  pointerAtEnding: boolean
  dashed: boolean
  curved: boolean
}

export type BoardObject =
  | ShapeObject
  | FrameObject
  | LineObject
  | CardObject
  | TextObject
  | FreehandObject
  | ConnectorObject

export interface UserProfile {
  id: string
  name: string
  color: string
}

export interface RemoteCursor {
  userId: string
  name: string
  color: string
  x: number // world X
  y: number // world Y
  tool: ToolType
  lastSeen: number
}

export interface ViewportState {
  x: number
  y: number
  scale: number
}

export interface HistoryAction {
  id: string
  userId: string
  timestamp: number
  label: string
  // Before and after snapshots ONLY for the affected object IDs
  before: Record<string, BoardObject | null>
  after: Record<string, BoardObject | null>
}

export type LiveEventAction =
  | 'draw'
  | 'move'
  | 'transform'
  | 'connect'
  | 'edit-text'
  | 'cancel'

export type SyncMessage =
  | {
      type: 'presence:hello'
      senderId: string
      user: UserProfile
    }
  | {
      type: 'presence:cursor'
      senderId: string
      cursor: RemoteCursor
    }
  | {
      type: 'presence:leave'
      senderId: string
    }
  | {
      type: 'board:request-sync'
      senderId: string
    }
  | {
      type: 'board:full-sync'
      senderId: string
      objects: BoardObject[]
    }
  | {
      type: 'board:patch'
      senderId: string
      upserts: BoardObject[]
      deletes: string[]
    }
  | {
      type: 'board:live'
      senderId: string
      action: LiveEventAction
      objects: BoardObject[]
      deletes?: string[]
    }
  | {
      // Ephemeral laser-pointer trail sample (never persisted, auto-fades on every peer)
      type: 'laser:point'
      senderId: string
      color: string
      x: number // world X
      y: number // world Y
      end?: boolean // true when the stroke was released
    }
  | {
      type: 'viewport:sync'
      senderId: string
      viewport: ViewportState
    }

/** Serialized into the system clipboard (text/plain) when copying board objects. */
export interface ClipboardPayload {
  app: 'miroflow'
  kind: 'objects'
  version: 1
  copiedAt: number
  objects: BoardObject[]
}

export interface BoardNotice {
  id: number
  title: string
  description?: string
  color?: 'success' | 'error' | 'info'
}

export interface WhiteboardExportPayload {
  version: '1.0'
  name: string
  exportedAt: string
  viewport: ViewportState
  objects: BoardObject[]
}
