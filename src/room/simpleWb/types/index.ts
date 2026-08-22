/**
 * Shared type definitions for the collaborative whiteboard.
 */

export type ToolId =
  | 'select'
  | 'pan'
  | 'freehand'
  | 'brush'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'text'
  | 'eraser'

/** Serialized fabric object (output of `object.toObject()`), always carrying our `uid`. */
export type SerializedObject = Record<string, unknown> & { uid: string }

/** Viewport transform matrix as used by fabric: [scaleX, skewY, skewX, scaleY, translateX, translateY] */
export type ViewportMatrix = [number, number, number, number, number, number]

/** Which way to move the selection through the stacking order. */
export type LayerAction = 'front' | 'forward' | 'backward' | 'back'

/**
 * Stacking-order state of the current selection, used to drive the arrange
 * controls (and to grey them out when a move would be a no-op).
 */
export interface LayerState {
  /** Objects in the document. */
  total: number
  /** 1-based layer of the topmost selected object; 0 when nothing is selected. */
  position: number
  /** At least one selected object has an unselected object above it. */
  canRaise: boolean
  /** At least one selected object has an unselected object below it. */
  canLower: boolean
}

/**
 * Which style properties actually apply to the current selection.
 *
 * Derived from the selected objects themselves so the style bar can hide
 * controls that would do nothing — a freehand path has no font, a line has no
 * interior fill. Flags are a *union* over the selection: a mixed rect+text
 * selection shows both, and each property lands only on the objects that
 * support it.
 */
export interface SelectionCapabilities {
  /** The colour swatch applies (stroke for shapes, fill for text). */
  color: boolean
  /** Stroke width and dash pattern apply — everything except text. */
  strokeWidth: boolean
  /** An interior fill applies — shapes enclosing an area (rect / ellipse). */
  fill: boolean
  /** Font family / size / bold / italic apply — text objects. */
  text: boolean
}

/** Drawing style applied to newly created objects and to the current selection. */
export interface StyleState {
  stroke: string
  fill: string
  fillEnabled: boolean
  strokeWidth: number
  strokeStyle: 'solid' | 'dashed' | 'dotted'
  opacity: number
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
  eraserWidth: number
  /**
   * The brush tool keeps its own width and opacity, separate from `strokeWidth`
   * and `opacity`. A brush is usually wanted much thicker and more translucent
   * than a shape outline, and having it share the shape values meant switching
   * tools re-tuned the settings you had just dialled in.
   */
  brushWidth: number
  brushOpacity: number
}

/* ------------------------------------------------------------------ */
/* Sync protocol (BroadcastChannel)                                    */
/* ------------------------------------------------------------------ */

export interface AddOp {
  t: 'add'
  objects: SerializedObject[]
}

export interface ModifyOp {
  t: 'modify'
  /** uid -> partial props changed */
  changes: Record<string, Record<string, unknown>>
}

export interface RemoveOp {
  t: 'remove'
  uids: string[]
}

/** Full canvas replacement (import / clear / initial state handshake). */
export interface ReplaceOp {
  t: 'replace'
  objects: SerializedObject[]
  background?: string
}

export interface ReorderOp {
  t: 'reorder'
  /** Complete stacking order by uid, bottom -> top. */
  order: string[]
}

/** A document-mutating operation. These are the ops that go on the history stack. */
export type DocOp = AddOp | ModifyOp | RemoveOp | ReplaceOp | ReorderOp

/** An undoable history entry: how to apply forward, and how to revert. */
export interface HistoryEntry {
  id: string
  label: string
  /** Author peer id, so remote peers can attribute the change. */
  author: string
  redo: DocOp[]
  undo: DocOp[]
}

/**
 * Every message body. The transport stamps `peer` and `seq` onto these, so
 * callers never construct them by hand — see `SyncMessage` / `OutgoingMessage`.
 *
 * Display name and colour are always derived from `peer` via `peerIdentity()`,
 * so identity never travels on the wire and can't disagree between tabs.
 */
export type SyncBody =
  /** A committed change plus its history entry, broadcast to peers. */
  | { type: 'commit'; entry: HistoryEntry }
  /** An undo/redo performed by a peer: the resulting ops to apply verbatim. */
  | { type: 'history'; direction: 'undo' | 'redo'; entryId: string; ops: DocOp[] }
  /** Live, uncommitted transform preview while dragging/scaling. */
  | { type: 'live'; changes: Record<string, Record<string, unknown>> }
  /** Live free-drawing preview stroke (path data being drawn right now). */
  | { type: 'ink'; strokeId: string; path: SerializedObject | null }
  /** Viewport (pan/zoom) broadcast. */
  | { type: 'viewport'; vpt: ViewportMatrix }
  /** Remote pointer position, in scene coordinates. */
  | { type: 'cursor'; x: number; y: number; tool: ToolId }
  /** Theme change broadcast. */
  | { type: 'theme'; theme: 'light' | 'dark' }
  /** Selection highlight broadcast. */
  | { type: 'selection'; uids: string[] }
  /** A new peer asks for the current document state. */
  | { type: 'hello' }
  /** Response to `hello` with the full snapshot. */
  | {
      type: 'welcome'
      to: string
      objects: SerializedObject[]
      vpt: ViewportMatrix
      theme: 'light' | 'dark'
      /**
       * Adopt this snapshot even when the canvas already has objects.
       *
       * Peer-to-peer `welcome`s are advisory — a tab that has already drawn
       * something must not have it wiped by another tab's answer. A snapshot from
       * the server is authoritative: it is what every other participant agrees
       * on, so on reconnect it has to win over whatever is on screen locally.
       */
      force?: boolean
    }
  /** Heartbeat so peers can expire stale presence entries. */
  | { type: 'ping' }
  /** Sent on unload so peers can drop the cursor immediately. */
  | { type: 'bye' }

/** Envelope added by the transport. */
export interface SyncEnvelope {
  peer: string
  seq: number
}

export type SyncMessage = SyncBody & SyncEnvelope

/** Narrow a message to a single variant, e.g. `Msg<'commit'>`. */
export type Msg<K extends SyncBody['type']> = Extract<SyncBody, { type: K }> & SyncEnvelope

export interface PeerPresence {
  id: string
  name: string
  color: string
  x: number
  y: number
  tool: ToolId
  lastSeen: number
  visible: boolean
  selection: string[]
}
