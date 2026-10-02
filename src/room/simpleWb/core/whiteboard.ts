import {
    Canvas,
    Ellipse,
    IText,
    Line,
    Path,
    PencilBrush,
    Point,
    Rect,
    Shadow,
    Image,
    type FabricObject,
    type TDataUrlOptions,
    type TPointerEvent,
    type TPointerEventInfo
} from 'fabric'
import type {
    DocOp,
    LayerAction,
    LayerState, PeerPresence,
    SelectionCapabilities,
    SerializedObject,
    StyleState,
    SyncMessage,
    ToolId,
    ViewportMatrix
} from '@/room/simpleWb/types'
import {History} from './history'
import {uid} from './ids'
import {SyncChannel} from './syncChannel'
import type {Transport} from './transport'
import {
    asTracked,
    deserialize,
    diffProps,
    isTracked,
    serialize,
    serializeAll,
    snapshotProps,
    type Tracked
} from './serialize'
import simpleWb from "@/room/simpleWb/simpleWb.ts";
import {useSimpleWbStore} from "@/room/simpleWb/simpleWbStore.ts";
import {wbService} from "@/room/simpleWb/wbService.ts";
import wbMinify from "@/room/simpleWb/minify.ts";
import {reactive} from "vue";

export const MIN_ZOOM = 0.05
export const MAX_ZOOM = 20

/** Below this drag distance a shape gesture is treated as a click, not a draw. */
const MIN_SHAPE_SIZE = 4

export interface WhiteboardEvents {
    /** Selection changed (uids of currently selected objects). */
    selection: (uids: string[]) => void
    /** Viewport changed — zoom level for the UI readout. */
    viewport: (zoom: number) => void
    /** History depth/availability changed. */
    history: () => void
    /** A peer message that the presence layer cares about. */
    peer: (msg: SyncMessage) => void
    /** Object count changed. */
    objects: (count: number) => void
    /** Stacking order or selection changed — arrange controls need a refresh. */
    layers: (state: LayerState) => void
    /** Remote request to change theme. */
    theme: (theme: 'light' | 'dark') => void
}

type Listener<K extends keyof WhiteboardEvents> = WhiteboardEvents[K]

export interface WhiteboardOptions {
    el: HTMLCanvasElement
    style: StyleState
    theme: 'light' | 'dark'
    /**
     * Sync transport. Optional so the engine still stands up on its own (tests,
     * and the no-backend case); omitting it uses same-origin BroadcastChannel.
     */
    transport?: Transport
}

/**
 * Owns the fabric canvas and every mutation path into it.
 *
 * Invariants worth knowing when reading this file:
 *  - Every object on the canvas has a `uid`; that is the only identity used
 *    across tabs and in history ops.
 *  - `applyOps` is the *single* place the document is mutated. Local edits build
 *    ops, apply them, and broadcast them; remote edits apply the same ops. This
 *    means there is exactly one code path to reason about for convergence.
 *  - `suppressEvents` guards fabric's own event handlers from firing while we
 *    apply remote ops, which would otherwise echo back as new local commits.
 */
export class Whiteboard {
    readonly canvas: Canvas
    /**
     * The sync transport. Typed as the `Transport` interface rather than a concrete
     * class so the engine is identical whether messages travel between tabs or
     * through the Go server.
     */
    readonly channel: Transport
    readonly history = new History()
    readonly peerId: string

    style: StyleState
    tool: ToolId = 'select'
    theme: 'light' | 'dark'

     clearPeers(): void {}

    private listeners: { [K in keyof WhiteboardEvents]: Set<Listener<K>> } = {
        selection: new Set(),
        viewport: new Set(),
        history: new Set(),
        peer: new Set(),
        objects: new Set(),
        layers: new Set(),
        theme: new Set()
    }

    /** uid -> object, for O(1) op application. */
    private index = new Map<string, Tracked>()

    /** True while applying remote ops — blocks re-broadcast. */
    private suppressEvents = false

    /* -- in-progress local gesture state -- */
    private draftShape: Tracked | null = null
    private draftOrigin: Point | null = null
    private isPanning = false
    private panLast: Point | null = null
    /** True between pointer-down and pointer-up while the eraser is dragging. */
    private isErasing = false
    /** Set by abortGesture so the next fabric-created path is thrown away. */
    private discardNextPath = false
    /** Props of selected objects captured at gesture start, for undo diffs. */
    private transformSnapshot = new Map<string, Record<string, unknown>>()
    /** Text object being edited plus its pre-edit text, to commit one entry. */
    private textEditSnapshot: { uid: string; props: Record<string, unknown> } | null = null
    /** A new text box on the canvas but not yet in the document. */
    private pendingText: (Tracked & IText) | null = null

    /** Ghost objects rendering peers' in-flight strokes (never part of the doc). */
    private remoteInk = new Map<string, FabricObject>()

    /** Debounce handle for viewport broadcast. */
    private vptTimer: number | null = null
    private disposed = false
    private unsubscribeSync: (() => void) | null = null

    constructor(opts: WhiteboardOptions) {
        this.style = {...opts.style}
        this.theme = opts.theme
        // Identity comes from the transport when there is one: with a server, the
        // server assigns it (and rejects messages claiming any other id), which also
        // guarantees uniqueness across browsers rather than just across tabs.
        this.channel = opts.transport ?? new SyncChannel(uid('p'))
        this.peerId = this.channel.peerId

        this.canvas = new Canvas(opts.el, {
            preserveObjectStacking: true,
            selection: true,
            // Fabric's own touch scrolling would fight our gesture handling.
            allowTouchScrolling: false,
            enablePointerEvents: false,
            selectionFullyContained: false,
            uniformScaling: false,
            fireRightClick: true,
            stopContextMenu: true,
            targetFindTolerance: 8,
            perPixelTargetFind: false
        })

        this.canvas.freeDrawingBrush = new PencilBrush(this.canvas)
        this.applyStyleToBrush()
        this.applySelectionTheme()

        this.bindCanvasEvents()
        this.bindSync()
        this.history.onChange(() => this.emit('history'))
    }

    /* ------------------------------------------------------------------ */
    /* Event emitter                                                       */

    /* ------------------------------------------------------------------ */

    on<K extends keyof WhiteboardEvents>(event: K, fn: Listener<K>): () => void {
        this.listeners[event].add(fn)
        return () => this.listeners[event].delete(fn)
    }

    private emit<K extends keyof WhiteboardEvents>(
        event: K,
        ...args: Parameters<Listener<K>>
    ): void {
        for (const fn of this.listeners[event]) {
            ;(fn as (...a: unknown[]) => void)(...args)
        }
    }

    /* ------------------------------------------------------------------ */
    /* Document mutation — the single write path                            */

    /* ------------------------------------------------------------------ */

    /**
     * Apply document ops to the canvas. Pure with respect to sync: it never
     * broadcasts. Callers decide whether the ops were local (broadcast + history)
     * or remote (apply only).
     */
    async applyOps(ops: DocOp[]): Promise<void> {
        const wasSuppressed = this.suppressEvents
        this.suppressEvents = true
        try {
            for (const op of ops) {
                switch (op.t) {
                    case 'add': {
                        const objects = await deserialize(op.objects)
                        for (const obj of objects) {
                            // Re-adding an existing uid (redo after undo) must not duplicate.
                            const existing = this.index.get(obj.uid)
                            if (existing) this.canvas.remove(existing)
                            this.index.set(obj.uid, obj)
                            this.canvas.add(obj)
                        }
                        break
                    }
                    case 'modify': {
                        for (const [id, props] of Object.entries(op.changes)) {
                            const obj = this.index.get(id)
                            if (!obj) continue
                            await this.assignProps(obj, props)
                        }
                        break
                    }
                    case 'remove': {
                        for (const id of op.uids) {
                            const obj = this.index.get(id)
                            if (!obj) continue
                            this.index.delete(id)
                            this.canvas.remove(obj)
                        }
                        break
                    }
                    case 'reorder': {
                        this.applyOrder(op.order)
                        break
                    }
                    case 'replace': {
                        this.canvas.discardActiveObject()
                        this.canvas.remove(...this.canvas.getObjects())
                        this.index.clear()
                        const objects = await deserialize(op.objects)
                        for (const obj of objects) {
                            this.index.set(obj.uid, obj)
                            this.canvas.add(obj)
                        }
                        break
                    }
                }
            }
            this.canvas.requestRenderAll()
            this.emit('objects', this.index.size)
            this.emitLayers()
        } finally {
            this.suppressEvents = wasSuppressed
        }
    }

    /**
     * Re-stack the canvas to match a document order (bottom -> top).
     *
     * The op only names document objects, but the canvas also holds transient ones
     * (a draft shape, peers' in-flight ink). Rather than trying to interleave them
     * we rebuild the absolute order as "document objects as requested, previews on
     * top" — which is where previews belong anyway.
     */
    private applyOrder(order: string[]): void {
        const canvasObjects = this.canvas.getObjects()
        const documentSet = new Set<FabricObject>(this.documentObjects())
        const placed = new Set<FabricObject>()
        const desired: FabricObject[] = []

        for (const id of order) {
            const obj = this.index.get(id)
            if (obj && documentSet.has(obj) && !placed.has(obj)) {
                desired.push(obj)
                placed.add(obj)
            }
        }
        // A document object the op didn't mention (peer added it concurrently) keeps
        // its place at the top of the document block instead of falling out.
        for (const obj of canvasObjects) {
            if (documentSet.has(obj) && !placed.has(obj)) desired.push(obj)
        }
        for (const obj of canvasObjects) {
            if (!documentSet.has(obj)) desired.push(obj)
        }

        // Filling bottom-up is safe: everything below `i` is already final, so the
        // object we want next is always at an index >= i.
        desired.forEach((obj, i) => this.canvas.moveObjectTo(obj, i))
    }

    /**
     * Assign synced props to an object. `path` needs special handling because
     * fabric's Path stores parsed segment commands, and text needs a re-layout.
     */
    private async assignProps(obj: Tracked, props: Record<string, unknown>): Promise<void> {
        const {path, ...rest} = props
        if (path !== undefined && obj instanceof Path) {
            const [rebuilt] = await deserialize([
                {...(serialize(obj) as SerializedObject), path} as SerializedObject
            ])
            if (rebuilt instanceof Path) {
                obj.set({path: rebuilt.path})
            }
        }
        obj.set(rest)
        obj.setCoords()
        if (obj instanceof IText) obj.initDimensions()
    }

    /**
     * Commit a local change: apply, record history, broadcast.
     * This is the only way local edits enter the document.
     */
    private async commit(label: string, redo: DocOp[], undo: DocOp[]): Promise<void> {
        if (!redo.length) return
        await this.applyOps(redo)
        const entry = History.entry(label, this.peerId, redo, undo)
        this.history.push(entry)
        console.log(entry)
        //  let t =wbMinify.minify(entry)
        // if(t){
        //     (entry as any).redo[0].objects[0] = t
        // }
        console.log(entry)
        this.channel.post({type: 'commit', entry})
    }

    private async commitMyTransform(label: string, redo: DocOp[], undo: DocOp[]): Promise<void> {
        //ggggg
        if (!redo.length) return
        //await this.applyOps(redo)
        const entry = History.entry(label, this.peerId, redo, undo)
        this.history.push(entry)
       // wbMinify.minify(entry)
        this.channel.post({type: 'commit', entry})
    }

    /* ------------------------------------------------------------------ */
    /* Public commands                                                     */

    /* ------------------------------------------------------------------ */

    async undo(): Promise<void> {
        console.log('undo')
        this.canvas.discardActiveObject() //.discardActiveGroup();
        this.canvas.renderAll();
        const step = this.history.undo()
        if (!step) return
        await this.applyOps(step.ops)
        this.channel.post({
            type: 'history',
            direction: 'undo',
            entryId: step.entry.id,
            ops: step.ops
        })
        this.refreshSelectionAfterHistory()
    }

    async redo(): Promise<void> {
        this.canvas.discardActiveObject() //.discardActiveGroup();
        this.canvas.renderAll();
        const step = this.history.redo()
        if (!step) return
        await this.applyOps(step.ops)
        this.channel.post({
            type: 'history',
            direction: 'redo',
            entryId: step.entry.id,
            ops: step.ops
        })
        this.refreshSelectionAfterHistory()
    }

    /** Drop selection references to objects that history may have removed. */
    private refreshSelectionAfterHistory(): void {
        const active = this.canvas.getActiveObjects()
        if (active.some((o) => !isTracked(o) || !this.index.has(o.uid))) {
            this.canvas.discardActiveObject()
            this.canvas.requestRenderAll()
        }
        this.emitSelection()
    }

    async deleteSelection(): Promise<void> {
        const targets = this.canvas.getActiveObjects().filter(isTracked)
        if (!targets.length) return
        const before = serializeAll(targets)
        this.canvas.discardActiveObject()
        await this.commit(
            targets.length > 1 ? `Delete ${targets.length} objects` : 'Delete object',
            [{t: 'remove', uids: targets.map((o) => o.uid)}],
            [{t: 'add', objects: before}]
        )
    }

    async clearBoard(): Promise<void> {
        const objects = this.documentObjects()
        if (!objects.length) return
        const before = serializeAll(objects)
        await this.commit(
            'Clear board',
            [{t: 'remove', uids: objects.map((o) => o.uid)}],
            [{t: 'add', objects: before}]
        )
    }

    async duplicateSelection(): Promise<void> {
        const targets = this.canvas.getActiveObjects().filter(isTracked)
        if (!targets.length) return
        const clones = targets.map((obj) => {
            const data = serialize(obj)
            return {
                ...data,
                uid: uid('o'),
                left: (data.left as number) + 24,
                top: (data.top as number) + 24
            } as SerializedObject
        })
        await this.commit(
            'Duplicate',
            [{t: 'add', objects: clones}],
            [{t: 'remove', uids: clones.map((c) => c.uid)}]
        )
        const added = clones.map((c) => this.index.get(c.uid)).filter(Boolean) as Tracked[]
        if (added.length === 1) this.canvas.setActiveObject(added[0])
        this.canvas.requestRenderAll()
    }

    /* ---- stacking order ---- */

    /**
     * Move the selection through the stacking order.
     *
     * Emitted as a single `reorder` op carrying the *complete* bottom-to-top uid
     * order rather than a relative nudge. That costs a few bytes but means peers
     * converge on an absolute order instead of replaying a delta against a stack
     * that may have shifted underneath them — and it makes the undo payload
     * simply the previous order.
     */
    async moveSelection(action: LayerAction): Promise<void> {
        const selected = new Set(
            this.canvas
                .getActiveObjects()
                .filter(isTracked)
                .map((o) => o.uid)
                .filter((id) => this.index.has(id))
        )
        if (!selected.size) return

        const before = this.documentObjects().map((o) => o.uid)
        const after = reorderUids(before, action, selected)
        // Already at the edge — don't record a history entry that changes nothing.
        if (!after) return

        await this.commit(
            LAYER_LABELS[action],
            [{t: 'reorder', order: after}],
            [{t: 'reorder', order: before}]
        )
    }

    /**
     * Stacking position of the selection, for the arrange controls.
     *
     * `canRaise`/`canLower` ask whether a move would actually do anything, so a
     * selection that already sits on top reports `canRaise: false` even though it
     * has objects below it.
     */
    layerState(): LayerState {
        const order = this.documentObjects().map((o) => o.uid)
        const selected = new Set(
            this.canvas
                .getActiveObjects()
                .filter(isTracked)
                .map((o) => o.uid)
        )

        let minSelected = Infinity
        let maxSelected = -Infinity
        let minFree = Infinity
        let maxFree = -Infinity
        order.forEach((id, i) => {
            if (selected.has(id)) {
                minSelected = Math.min(minSelected, i)
                maxSelected = Math.max(maxSelected, i)
            } else {
                minFree = Math.min(minFree, i)
                maxFree = Math.max(maxFree, i)
            }
        })

        if (maxSelected < 0) {
            return {total: order.length, position: 0, canRaise: false, canLower: false}
        }
        return {
            total: order.length,
            // 1-based, counting from the bottom, using the topmost selected object.
            position: maxSelected + 1,
            canRaise: maxFree > minSelected,
            canLower: minFree < maxSelected
        }
    }

    private emitLayers(): void {
        this.emit('layers', this.layerState())
    }

    /**
     * Apply the current style panel values to the selected objects, producing one
     * history entry. Used when the user tweaks a dropdown with a live selection.
     */
    async applyStyleToSelection(patch: Partial<StyleState>): Promise<void> {
        const targets = this.canvas.getActiveObjects().filter(isTracked)
        if (!targets.length) return

        const redo: Record<string, Record<string, unknown>> = {}
        const undo: Record<string, Record<string, unknown>> = {}

        for (const obj of targets) {
            const props = this.styleToProps(patch, obj)
            if (!Object.keys(props).length) continue
            const before: Record<string, unknown> = {}
            const raw = obj.toObject() as Record<string, unknown>
            for (const key of Object.keys(props)) before[key] = raw[key]
            redo[obj.uid] = props
            undo[obj.uid] = before
        }
        if (!Object.keys(redo).length) return
        await this.commit('Change style', [{t: 'modify', changes: redo}], [
            {t: 'modify', changes: undo}
        ])
    }

    /** Translate style-panel values into fabric props appropriate for an object. */
    private styleToProps(
        patch: Partial<StyleState>,
        obj?: FabricObject
    ): Record<string, unknown> {
        //console.error('styleToProps')
        const props: Record<string, unknown> = {}
        const isText = obj instanceof IText
        const isPathOrLine = obj instanceof Path || obj instanceof Line

        if (patch.stroke !== undefined) {
            // Free-drawn paths and text read their colour from different props.
            if (isText) props.fill = patch.stroke
            else props.stroke = patch.stroke
        }
        if (patch.strokeWidth !== undefined && !isText) props.strokeWidth = patch.strokeWidth
        if (patch.opacity !== undefined) props.opacity = patch.opacity
        if (patch.strokeStyle !== undefined && !isText) {
            props.strokeDashArray = dashArrayFor(
                patch.strokeStyle,
                patch.strokeWidth ?? this.style.strokeWidth
            )
        }
        if ((patch.fill !== undefined || patch.fillEnabled !== undefined) && !isText && !isPathOrLine) {
            const enabled = patch.fillEnabled ?? this.style.fillEnabled
            props.fill = enabled ? (patch.fill ?? this.style.fill) : 'transparent'
        }
        if (isText) {
            if (patch.fontFamily !== undefined) props.fontFamily = patch.fontFamily
            if (patch.fontSize !== undefined) props.fontSize = patch.fontSize
            if (patch.fontWeight !== undefined) props.fontWeight = patch.fontWeight
            if (patch.fontStyle !== undefined) props.fontStyle = patch.fontStyle
        }
        return props
    }

    setStyle(patch: Partial<StyleState>): void {
        this.style = {...this.style, ...patch}
        this.applyStyleToBrush()
    }

    private applyStyleToBrush(): void {
        const brush = this.canvas.freeDrawingBrush
        if (!brush) return
        if (this.tool === 'eraser') {
            // The eraser is implemented as object removal (see handleEraseAt), so the
            // brush only ever draws the transient cursor trail.
            brush.color = this.theme === 'dark' ? '#ffffff22' : '#00000022'
            brush.width = this.style.eraserWidth
            brush.shadow = null
            brush.strokeDashArray = null
            return
        }
        // The brush has its own width/opacity so it can be a fat translucent marker
        // without disturbing the shape-outline settings.
        const isBrush = this.tool === 'brush'
        const width = isBrush ? this.style.brushWidth : this.style.strokeWidth
        const opacity = isBrush ? this.style.brushOpacity : this.style.opacity

        // Fabric brushes have no opacity of their own, so bake alpha into the colour.
        // Without this the wet ink would preview at full strength and then jump to
        // the real opacity the moment the stroke was committed.
        brush.color = withAlpha(this.style.stroke, opacity)
        brush.width = width
        brush.strokeLineCap = 'round'
        brush.strokeLineJoin = 'round'
        brush.strokeDashArray = dashArrayFor(this.style.strokeStyle, width)
        brush.shadow = isBrush
            ? new Shadow({color: withAlpha(this.style.stroke, opacity), blur: width * 1.2})
            : null
        if (brush instanceof PencilBrush) {
            brush.decimate = isBrush ? 1.2 : 0.4
        }
    }

    setTool(tool: ToolId): void {
        //console.error('setTool', tool, useSimpleWbStore().getReadOnly)
        if (tool != 'pan') {
            if (useSimpleWbStore().getReadOnly) {
                console.log('getReadOnly return', tool)
                tool = 'pan'
            }
        }
        useSimpleWbStore().toolId = tool
        this.tool = tool
        const c = this.canvas
        this.cancelDraft()

        c.isDrawingMode = tool === 'freehand' || tool === 'brush' || tool === 'eraser'
        c.selection = tool === 'select'
        c.skipTargetFind = tool !== 'select'
        c.defaultCursor = tool === 'pan' ? 'grab' : tool === 'select' ? 'default' : 'crosshair'
        c.hoverCursor = tool === 'select' ? 'move' : c.defaultCursor

        // Only the select tool may show handles.
        for (const obj of c.getObjects()) {
            obj.selectable = tool === 'select'
            obj.evented = tool === 'select'
        }
        if (tool !== 'select') c.discardActiveObject()
        this.applyStyleToBrush()
        c.requestRenderAll()
    }

    setTheme(theme: 'light' | 'dark', broadcast = true): void {
        this.theme = theme
        this.applySelectionTheme()
        this.applyStyleToBrush()
        this.canvas.requestRenderAll()
        if (broadcast) this.channel.post({type: 'theme', theme})
    }

    private applySelectionTheme(): void {
        const accent = this.theme === 'dark' ? '#60a5fa' : '#2563eb'
        this.canvas.selectionColor = this.theme === 'dark' ? 'rgba(96,165,250,0.18)' : 'rgba(37,99,235,0.12)'
        this.canvas.selectionBorderColor = accent
        this.canvas.selectionLineWidth = 1
        FabricDefaults.apply(accent, this.theme)
    }

    /* ------------------------------------------------------------------ */
    /* Viewport                                                            */

    /* ------------------------------------------------------------------ */

    get zoom(): number {
        return this.canvas.getZoom()
    }

    zoomToPoint(point: Point, zoom: number, broadcast = true): void {
        this.canvas.zoomToPoint(point, clampZoom(zoom))
        this.afterViewportChange(broadcast)
    }

    zoomBy(factor: number): void {
        const center = new Point(this.canvas.getWidth() / 2, this.canvas.getHeight() / 2)
        this.zoomToPoint(center, this.zoom * factor)
    }

    /** Pan by a delta in viewport (screen) pixels. */
    panBy(dx: number, dy: number): void {
        this.canvas.relativePan(new Point(dx, dy))
        console.log('panby', dx, dy)
        //  wbService.setViewport()
        this.afterViewportChange(true)
    }

    resetViewport(): void {
        console.log('resetViewport')
        const f = wbService.activeFile
        let left = 0
        let top = 0
        if (f.ID > 0) {

            let gx = f.width/2
            let gy = f.height/2
            //bounds = {minX: -gx, minY: -gy, maxX: gx, maxY: gy}
            const w = this.canvas.width
            const h = this.canvas.height
            if (w > f.width) {
                left = (w - f.width) / 2
            }
            if(h > f.height) {
                top = (h - f.height) / 2
            }
            this.canvas.setViewportTransform([1, 0, 0, 1, gx+left, gy+top])
        }
        else {
            this.canvas.setViewportTransform([1, 0, 0, 1, left, top])
        }


        //this.canvas.setZoom(1)
        this.afterViewportChange(true)
    }

    /**
     * Abandon whatever gesture is in flight without committing it.
     *
     * Needed when a second finger lands mid-stroke: the first finger has already
     * started a fabric free-draw or a draft shape, and that partial gesture must
     * be discarded rather than turned into a stray object.
     *
     * Fabric has no public "cancel current stroke" API, so instead of poking at
     * brush internals we let fabric finish the stroke normally and drop the
     * resulting path in `onPathCreated`. The wet-ink layer is cleared so the user
     * never sees the discarded stroke.
     */
    abortGesture(): void {
        this.cancelDraft()
        if (this.isPanning) this.endPan()
        if (this.canvas.isDrawingMode) {
            this.discardNextPath = true
            this.canvas.clearContext(this.canvas.contextTop)
        }
        this.isErasing = false
        this.eraseBuffer.clear()
        this.canvas.requestRenderAll()
    }

    /** Fit all content into view with a margin, like Miro's "zoom to fit". */
    fitToContent(): void {
        let bg = this.canvas.backgroundImage

        const f = wbService.activeFile
        //ppppp
        let bounds = this.contentBounds()
        let x = 1000
        let y = 1000
        let gx = bg?.width/2
        let gy = bg?.height/2
        if (!bounds) {
            // this.resetViewport()
            if (f.ID == 0)
                bounds = {minX: 0, minY: 0, maxX: 1000, maxY: 1000}
            else bounds = {minX: -gx, minY: -gy, maxX: gx, maxY: gy}
            console.warn("bbb nbg ",bounds)
            // return
        }else {
            if(f.ID==0) bounds = {minX: Math.min(0 , bounds.minX) , minY: Math.min(0 , bounds.minY), maxX: Math.max(x , bounds.maxX), maxY: Math.max(y , bounds.maxY)}
            else bounds = {minX: Math.min(-gx , bounds.minX) , minY: Math.min(-gy , bounds.minY), maxX: Math.max(gx , bounds.maxX), maxY: Math.max(gy , bounds.maxY)}
        }
        let {minX, minY, maxX, maxY} = bounds
        console.log(bounds)

        // if (f.ID == 0) {
        //
        // } else {
        //     minX = Math.min(0, minX)
        //     minY = Math.min(0, minY)
        //     maxX = Math.max(f.width, maxX)
        //     maxY = Math.max(f.height, maxY)
        // }
        const pad = 10
        const vw = this.canvas.getWidth()
        const vh = this.canvas.getHeight()
        const zoom = clampZoom(
            Math.min((vw - pad * 2) / (maxX - minX || 1), (vh - pad * 2) / (maxY - minY || 1))
        )
        console.log('zoom', zoom)

        // let left = 0
        // let top = 0
        // if (f.ID > 0) {
        //     const w = this.canvas.width
        //     const h = this.canvas.height
        //     if (w > f.width) {
        //         left = (w - f.width)/2
        //     }
        //     if(h > f.height) {
        //         top = (h - f.height) /2
        //     }
        // }
        // this.canvas.setViewportTransform([zoom, 0, 0, zoom, left,  top])
        // this.afterViewportChange(true)
        // return


        const cx = ( maxX + minX)/2
        const cy = (minY + maxY) / 2
       // this.canvas.setViewportTransform([zoom, 0, 0, zoom, 0, 0])
        this.canvas.setViewportTransform([zoom, 0, 0, zoom, vw/2 - cx * zoom, vh/2 - cy * zoom])
        this.afterViewportChange(true)
        //wbService.setViewport()
    }
    fitToContentOld(): void {
        const f = wbService.activeFile
        //ppppp
        let bounds = this.contentBounds()
        let x = 1000
        let y = 1000
        if (!bounds) {
            // this.resetViewport()
            if (f.ID == 0)
                bounds = {minX: 0, minY: 0, maxX: 1000, maxY: 1000}
            else bounds = {minX: 0, minY: 0, maxX: 300, maxY: 300}
            // return
        }else {
            bounds = {minX: Math.min(0 , bounds.minX) , minY: Math.min(0 , bounds.minY), maxX: Math.max(x , bounds.maxX), maxY: Math.max(y , bounds.maxY)}
        }
        let {minX, minY, maxX, maxY} = bounds
        console.log(bounds)

        if (f.ID == 0) {

        } else {
            minX = Math.min(0, minX)
            minY = Math.min(0, minY)
            maxX = Math.max(f.width, maxX)
            maxY = Math.max(f.height, maxY)
        }
        const pad = 10
        const vw = this.canvas.getWidth()
        const vh = this.canvas.getHeight()
        const zoom = clampZoom(
            Math.min((vw - pad * 2) / (maxX - minX || 1), (vh - pad * 2) / (maxY - minY || 1))
        )
        console.log('zoom', zoom)
        const cx = (minX + maxX) / 2
        const cy = (minY + maxY) / 2
        this.canvas.setViewportTransform([zoom, 0, 0, zoom, vw / 2 - cx * zoom, vh / 2 - cy * zoom])
        this.afterViewportChange(true)
        //wbService.setViewport()
    }
    setViewport(vpt: ViewportMatrix): void {
        console.log('setViewport', vpt)
        this.canvas.setViewportTransform([...vpt])
        this.canvas.requestRenderAll()
        this.emit('viewport', this.zoom)
        wbService.setViewport()
        //console.warn('viewport', this.zoom , ...vpt)
    }

    private afterViewportChange(broadcast: boolean): void {
        // console.log('afterViewportChange', ...this.canvas.viewportTransform)
        // console.log('zoom', this.zoom)
        wbService.setViewport()
        this.canvas.requestRenderAll()
        this.emit('viewport', this.zoom)
        if (!broadcast || true) return //ggggg
        // Coalesce the flood of events a pinch/wheel gesture produces.
        if (this.vptTimer !== null) return
        this.vptTimer = window.setTimeout(() => {
            this.vptTimer = null
            this.channel.post({
                type: 'viewport',
                vpt: [...this.canvas.viewportTransform] as ViewportMatrix
            })
        }, 40)
    }

    resize(width: number, height: number): void {
        this.canvas.setDimensions({width, height})
        this.canvas.requestRenderAll()
    }

    /* ------------------------------------------------------------------ */
    /* Import / export                                                     */

    /* ------------------------------------------------------------------ */

    exportJSON(): string {
        return JSON.stringify(
            {
                version: 1,
                app: 'collab-whiteboard',
                exportedAt: new Date().toISOString(),
                viewport: [...this.canvas.viewportTransform],
                objects: serializeAll(this.documentObjects())
            },
            null,
            2
        )
    }

    /**
     * Replace the board with imported content. This is a normal undoable commit,
     * so an accidental import can be undone and peers stay in sync.
     */
    async importJSON(text: string): Promise<number> {
        const parsed: unknown = JSON.parse(text)
        const raw = extractObjects(parsed)
        if (!raw) throw new Error('Unrecognised file: expected an array of objects or { objects: [...] }.')

        // Guarantee every imported object has a uid, even from a foreign exporter.
        const objects: SerializedObject[] = raw.map((o) => ({
            ...o,
            uid: typeof o.uid === 'string' && o.uid ? o.uid : uid('o')
        }))

        const before = serializeAll(this.documentObjects())
        await this.commit(
            'Import board',
            [{t: 'replace', objects}],
            [{t: 'replace', objects: before}]
        )

        const vp = (parsed as { viewport?: unknown }).viewport
        if (Array.isArray(vp) && vp.length === 6 && vp.every((n) => typeof n === 'number')) {
            this.setViewport(vp as ViewportMatrix)
            this.channel.post({type: 'viewport', vpt: vp as ViewportMatrix})
        }
        return objects.length
    }

    /**
     * Render a PNG of the board content (not the viewport), so the export looks
     * the same regardless of how the user happened to be panned/zoomed.
     */
    exportPNG(multiplier = 2, background?: string): string {
        let bounds = this.contentBounds()
        let b  =  {minX: 0, minY: 0, maxX: 100, maxY: 100}
        if(!bounds) bounds= b
         let f= wbService.activeFile;
        if(f.ID != 0){
            const x =  f.width/2
            const y = f.height/2
            bounds={minX: Math.min(-x , bounds.minX), minY: Math.min(-y , bounds.minY), maxX: Math.max(x , bounds.maxX), maxY: Math.max(y , bounds.maxY)}
        }
        const prevBg = this.canvas.backgroundColor
        if (background) this.canvas.backgroundColor = background

        const options: TDataUrlOptions = {format: 'png', multiplier}
        if (bounds) {
            const pad = 24
            const zoom = this.zoom
            const vpt = this.canvas.viewportTransform
            // toCanvasElement's left/top/width/height are in *viewport* pixels,
            // so project the scene-space content box through the current transform.
            options.left = bounds.minX * zoom + vpt[4] - pad
            options.top = bounds.minY * zoom + vpt[5] - pad
            options.width = (bounds.maxX - bounds.minX) * zoom + pad * 2
            options.height = (bounds.maxY - bounds.minY) * zoom + pad * 2
        }

        // Ghost strokes from other tabs are previews, not board content.
        const ghosts = new Set(this.remoteInk.values())
        if (ghosts.size) options.filter = (obj) => !ghosts.has(obj as FabricObject)

        const url = this.canvas.toDataURL(options)
        this.canvas.backgroundColor = prevBg

        this.canvas.requestRenderAll()
        return url
    }

    /**
     * Objects that are actually part of the document.
     *
     * `canvas.getObjects()` also contains transient things — a draft shape being
     * dragged out, a text box still being typed, peers' in-flight ink ghosts —
     * which must never reach exports, history payloads or peer handshakes.
     */
    private documentObjects(): Tracked[] {
        const objects: Tracked[] = []
        for (const obj of this.canvas.getObjects()) {
            if (isTracked(obj) && this.index.get(obj.uid) === obj) objects.push(obj)
        }
        return objects
    }

    /** Scene-space bounding box of all board content, or null when empty. */
    private contentBounds(): { minX: number; minY: number; maxX: number; maxY: number } | null {
        const objects = this.documentObjects()
        if (!objects.length) return null
        let minX = Infinity
        let minY = Infinity
        let maxX = -Infinity
        let maxY = -Infinity
        for (const obj of objects) {
            const r = obj.getBoundingRect()
            minX = Math.min(minX, r.left)
            minY = Math.min(minY, r.top)
            maxX = Math.max(maxX, r.left + r.width)
            maxY = Math.max(maxY, r.top + r.height)
        }
        return {minX, minY, maxX, maxY}
    }

    dispose(): void {
        if (this.disposed) return
        this.disposed = true
        if (this.vptTimer !== null) window.clearTimeout(this.vptTimer)
        this.unsubscribeSync?.()
        //this.channel.post({ type: 'bye' })
        this.channel.close()
        void this.canvas.dispose()
    }

    /* ------------------------------------------------------------------ */
    /* Canvas event wiring (drawing gestures)                              */

    /* ------------------------------------------------------------------ */

    private bindCanvasEvents(): void {
        const c = this.canvas

        c.on('mouse:down', (opt) => this.onPointerDown(opt))
        c.on('mouse:move', (opt) => this.onPointerMove(opt))
        c.on('mouse:up', (opt) => this.onPointerUp(opt))
        c.on('mouse:wheel', (opt) => this.onWheel(opt))

        c.on('path:created', (opt) => void this.onPathCreated(opt))

        c.on('object:moving', () => this.broadcastLive())
        c.on('object:scaling', () => this.broadcastLive())
        c.on('object:rotating', () => {

            if( this.canvas.getActiveObjects().length>1) {
                this.canvas.discardActiveObject()
            }
            //this.setTool('pan')
            else this.broadcastLive()
        })
        //c.on('object:rotating', () => this.broadcastLive())
        c.on('object:skewing', () => this.broadcastLive())

        c.on('before:transform', () => this.captureTransformSnapshot())
        c.on('object:modified', () => void this.commitTransform())

        c.on('selection:created', ( selected:  any) => {
            console.log(selected)
            if( this.canvas.getActiveObjects().length>1){
                // const list = this.canvas.getObjects()
                // list.forEach(a=>{
                //     console.log(a.stroke)
                //     //if(a.stroke=='#ffffff')
                //     a.stroke='#000000'
                // })
                // // list[0].stroke="#00000"
                // // list[0].borderColor="#00000"
                // // selected.selected[1].stroke="#00000"
                // selected.selected[0].group.controls.mtr.visible=false
                // setTimeout(()=>{
                //     this.canvas.requestRenderAll()
                //     this.canvas.renderAll()
                //     this.canvas.renderAndReset()
                //     this.canvas.setZoom(this.canvas.getZoom()-0.0001)
                // },1000)
                selected.selected[0].group.controls.mtr.visible=false
                this.canvas.requestRenderAll()
            }

            // selected.selected[0].setControlsVisibility = {
            //     tl: true,
            //     tr: true,
            //     br: true,
            //     bl: true,
            //     ml: false,
            //     mt: false,
            //     mr: false,
            //     mb: false,
            //     mtr: false
            // };
            // selected.selected[0].controls.mtr.visible=false

            this.onSelectionChanged()
        })
        c.on('selection:updated', () => this.onSelectionChanged())
        c.on('selection:cleared', () => this.onSelectionChanged())

        c.on('text:editing:entered', (opt) => this.onTextEditStart(opt.target as IText))
        c.on('text:editing:exited', (opt) => this.onTextEditExited(opt.target as IText))
        c.on('text:changed', () => this.broadcastLive())

    }

    private onPointerDown(opt: TPointerEventInfo<TPointerEvent>): void {
        const scene = this.canvas.getScenePoint(opt.e)

        // Middle-click or space-drag pans regardless of active tool.
        const isMiddle = 'button' in opt.e && (opt.e as MouseEvent).button === 1
        if (this.tool === 'pan' || isMiddle) {
            this.beginPan(opt.e)
            return
        }
        if (this.tool === 'eraser') {
            this.isErasing = true
            this.eraseBuffer.clear()
            this.handleEraseAt(scene)
            return
        }
        if (this.tool === 'text') {
            this.createText(scene)
            return
        }
        if (this.tool === 'rect' || this.tool === 'ellipse' || this.tool === 'line') {
            this.beginDraftShape(scene)
            return
        }
    }

    private onPointerMove(opt: TPointerEventInfo<TPointerEvent>): void {
        const scene = this.canvas.getScenePoint(opt.e)
        this.broadcastCursor(scene)

        if (this.isPanning) {
            this.continuePan(opt.e)
            return
        }
        if (this.tool === 'eraser' && this.isErasing) {
            this.handleEraseAt(scene)
            return
        }
        if (this.draftShape && this.draftOrigin) {
            this.updateDraftShape(scene, opt.e)
        }
    }

    private onPointerUp(_opt: TPointerEventInfo<TPointerEvent>): void {
        if (this.isPanning) {
            this.endPan()
            return
        }
        if (this.tool === 'eraser') {
            this.isErasing = false
            void this.commitErase()
            return
        }
        if (this.draftShape) void this.commitDraftShape()
    }

    private onWheel(opt: TPointerEventInfo<WheelEvent>): void {
        const e = opt.e
        e.preventDefault()
        e.stopPropagation()

        // Ctrl/⌘ + wheel and pinch-zoom trackpad gestures zoom; plain wheel pans,
        // which is what users expect from an infinite canvas.
        if (e.ctrlKey || e.metaKey) {
            const factor = Math.pow(0.999, e.deltaY)
            this.zoomToPoint(this.canvas.getViewportPoint(e), this.zoom * factor)
        } else if (e.shiftKey) {
            this.canvas.relativePan(new Point(-e.deltaY, 0))
            this.afterViewportChange(true)
        } else {
            this.canvas.relativePan(new Point(-e.deltaX, -e.deltaY))
            this.afterViewportChange(true)
        }
    }

    /* ---- panning ---- */

    private beginPan(e: TPointerEvent): void {
        this.isPanning = true
        this.panLast = this.canvas.getViewportPoint(e)
        this.canvas.setCursor('grabbing')
        this.canvas.selection = false
    }

    private continuePan(e: TPointerEvent): void {
        if (!this.panLast) return
        const now = this.canvas.getViewportPoint(e)
        this.canvas.relativePan(new Point(now.x - this.panLast.x, now.y - this.panLast.y))
        this.panLast = now
        wbService.setViewport()
        this.afterViewportChange(true)
    }

    private endPan(): void {
        this.isPanning = false
        this.panLast = null
        this.canvas.setCursor(this.tool === 'pan' ? 'grab' : 'default')
        this.canvas.selection = this.tool === 'select'
    }

    /* ---- shape drafting (rect / ellipse / line) ---- */

    private beginDraftShape(origin: Point): void {
        const shape = this.buildShape(this.tool, origin)
        if (!shape) return
        this.draftOrigin = origin
        this.draftShape = shape
        // Draft lives on the canvas but outside `index` until committed, so it is
        // never included in ops, exports or peer state.
        shape.selectable = false
        shape.evented = false
        this.canvas.add(shape)
        this.canvas.requestRenderAll()
    }

    private buildShape(tool: ToolId, origin: Point): Tracked | null {
        const stroke = this.style.stroke
        const dash = dashArrayFor(this.style.strokeStyle, this.style.strokeWidth)
        const common = {
            uid: uid('o'),
            stroke,
            strokeWidth: this.style.strokeWidth,
            strokeDashArray: dash,
            strokeUniform: true,
            opacity: this.style.opacity,
            fill: this.style.fillEnabled ? this.style.fill : 'transparent',
            objectCaching: false
        }
        if (tool === 'rect') {
            return asTracked(new Rect({...common, left: origin.x, top: origin.y, width: 1, height: 1}))
        }
        if (tool === 'ellipse') {
            return asTracked(new Ellipse({...common, left: origin.x, top: origin.y, rx: 1, ry: 1}))
        }
        if (tool === 'line') {
            return asTracked(
                new Line([origin.x, origin.y, origin.x, origin.y], {
                    ...common,
                    fill: undefined,
                    strokeLineCap: 'round'
                })
            )
        }
        return null
    }

    private updateDraftShape(scene: Point, e: TPointerEvent): void {
        const shape = this.draftShape
        const origin = this.draftOrigin
        if (!shape || !origin) return

        const shift = 'shiftKey' in e && (e as MouseEvent).shiftKey
        let dx = scene.x - origin.x
        let dy = scene.y - origin.y

        if (shape instanceof Line) {
            if (shift) {
                // Snap to 45° increments.
                const angle = Math.atan2(dy, dx)
                const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4)
                const len = Math.hypot(dx, dy)
                dx = Math.cos(snapped) * len
                dy = Math.sin(snapped) * len
            }
            shape.set({x2: origin.x + dx, y2: origin.y + dy})
        } else {
            if (shift) {
                // Constrain to a square/circle.
                const size = Math.max(Math.abs(dx), Math.abs(dy))
                dx = Math.sign(dx || 1) * size
                dy = Math.sign(dy || 1) * size
            }
            const left = Math.min(origin.x, origin.x + dx)
            const top = Math.min(origin.y, origin.y + dy)
            const width = Math.abs(dx)
            const height = Math.abs(dy)
            if (shape instanceof Ellipse) {
                shape.set({left, top, rx: Math.max(width / 2, 0.5), ry: Math.max(height / 2, 0.5)})
            } else {
                shape.set({left, top, width: Math.max(width, 1), height: Math.max(height, 1)})
            }
        }
        shape.setCoords()
        this.canvas.requestRenderAll()
        this.broadcastInk(shape.uid, serialize(shape))
    }

    private async commitDraftShape(): Promise<void> {
        const shape = this.draftShape
        this.draftShape = null
        this.draftOrigin = null
        if (!shape) return

        const rect = shape.getBoundingRect()
        const tooSmall =
            shape instanceof Line
                ? Math.hypot(shape.x2 - shape.x1, shape.y2 - shape.y1) < MIN_SHAPE_SIZE
                : rect.width < MIN_SHAPE_SIZE && rect.height < MIN_SHAPE_SIZE

        this.canvas.remove(shape)
        this.broadcastInk(shape.uid, null)
        if (tooSmall) {
            this.canvas.requestRenderAll()
            return
        }
        shape.objectCaching = true
        shape.selectable = this.tool === 'select'
        shape.evented = this.tool === 'select'
        const data = serialize(shape)
        await this.commit(
            `Draw ${shape instanceof Line ? 'line' : shape instanceof Ellipse ? 'ellipse' : 'rectangle'}`,
            [{t: 'add', objects: [data]}],
            [{t: 'remove', uids: [data.uid]}]
        )
    }

    private cancelDraft(): void {
        if (this.draftShape) {
            this.broadcastInk(this.draftShape.uid, null)
            this.canvas.remove(this.draftShape)
            this.draftShape = null
            this.draftOrigin = null
            this.canvas.requestRenderAll()
        }
        this.eraseBuffer.clear()
    }

    /* ---- free drawing ---- */

    private async onPathCreated(opt: { path: FabricObject }): Promise<void> {
        if (!(opt.path instanceof Path)) return
        //ggggg
        //console.log(opt.path.path)
        opt.path.path.forEach((a) => {
            if (a.length > 1) {
                for (let i = 1; i < a.length; i++) {
                    const b = a[i]
                    //console.log(b , typeof b)
                    a[i] = Number(Number(b).toFixed(2));
                }
            }

        })
        console.log(opt.path.path)
        const path = asTracked(opt.path)
        // Fabric adds the path itself; take it back so `commit` is the only writer.
        this.canvas.remove(path)
        // The eraser's stroke is only a cursor trail — erasing happens in
        // handleEraseAt — and an aborted gesture must leave nothing behind.
        if (this.tool === 'eraser' || this.discardNextPath) {
            this.discardNextPath = false
            this.canvas.requestRenderAll()
            return
        }
        const isBrush = this.tool === 'brush'
        path.uid = uid('o')
        // The brush baked its alpha into the stroke colour for the wet-ink preview
        // (see applyStyleToBrush). Move it back onto `opacity` and restore an opaque
        // stroke, otherwise the alpha would be applied twice and the style bar could
        // not read the value back for editing.
        path.opacity = isBrush ? this.style.brushOpacity : this.style.opacity
        path.stroke = this.style.stroke
        if (path.shadow) path.shadow.color = this.style.stroke
        path.selectable = this.tool === 'select'
        path.evented = this.tool === 'select'
        const data = serialize(path)
        this.broadcastInk(data.uid, null)
        await this.commit(
            isBrush ? 'Brush stroke' : 'Freehand stroke',
            [{t: 'add', objects: [data]}],
            [{t: 'remove', uids: [data.uid]}]
        )
    }

    /* ---- eraser ---- */

    /** Objects hit during the current erase gesture, kept for a single undo entry. */
    private eraseBuffer = new Map<string, SerializedObject>()

    private handleEraseAt(scene: Point): void {
        const radius = Math.max(this.style.eraserWidth / 2, 2)
        const tl = new Point(scene.x - radius, scene.y - radius)
        const br = new Point(scene.x + radius, scene.y + radius)

        for (const obj of [...this.canvas.getObjects()]) {
            if (!isTracked(obj) || !this.index.has(obj.uid)) continue
            if (this.eraseBuffer.has(obj.uid)) continue
            if (!obj.intersectsWithRect(tl, br) && !obj.containsPoint(scene)) continue
            this.eraseBuffer.set(obj.uid, serialize(obj))
            // Hide immediately for responsive feedback; the commit does the real removal.
            obj.set({opacity: (obj.opacity ?? 1) * 0.25})
        }
        if (this.eraseBuffer.size) this.canvas.requestRenderAll()
    }

    private async commitErase(): Promise<void> {
        if (!this.eraseBuffer.size) return
        const objects = [...this.eraseBuffer.values()]
        this.eraseBuffer.clear()
        // Restore opacity first so the undo payload holds the original values.
        for (const data of objects) {
            const obj = this.index.get(data.uid)
            if (obj) obj.set({opacity: data.opacity as number})
        }
        await this.commit(
            objects.length > 1 ? `Erase ${objects.length} objects` : 'Erase object',
            [{t: 'remove', uids: objects.map((o) => o.uid)}],
            [{t: 'add', objects}]
        )
    }

    /* ---- text ---- */

    /**
     * A brand-new text box starts life *outside* the document, exactly like a
     * draft shape. It is only committed once editing finishes, so "type a label"
     * is a single undo step rather than an empty add followed by an edit.
     */
    private createText(scene: Point): void {
        const text = asTracked(
            new IText('', {
                uid: uid('o'),
                left: scene.x,
                top: scene.y,
                fill: this.style.stroke,
                fontFamily: this.style.fontFamily,
                fontSize: this.style.fontSize,
                fontWeight: this.style.fontWeight,
                fontStyle: this.style.fontStyle,
                opacity: this.style.opacity,
                editable: true
            })
        )

        // Text needs the select tool to be interactive; switch so typing works.
        this.setTool('select')
        this.pendingText = text
        this.canvas.add(text)
        this.canvas.setActiveObject(text)
        text.enterEditing()
        this.canvas.requestRenderAll()
        const data = serialize(text)
        this.commit(
            'Add text',
            [{t: 'add', objects: [data]}],
            [{t: 'remove', uids: [data.uid]}]
        )
    }

    private onTextEditStart(target: IText | undefined): void {
        if (!isTracked(target)) return
        // A pending box has no committed state to diff against.
        if (target === this.pendingText) return
        this.textEditSnapshot = {uid: target.uid, props: snapshotProps(target)}
    }

    /**
     * `IText.exitEditing` keeps touching `this.canvas` *after* firing
     * `text:editing:exited`, so removing/re-adding the object straight from the
     * handler makes fabric explode on its own next line. Defer one microtask so
     * the whole dispatch has unwound before we mutate the document.
     */
    private onTextEditExited(target: IText | undefined): void {
        const snap = this.textEditSnapshot
        this.textEditSnapshot = null
        queueMicrotask(() => void this.onTextEditEnd(target, snap))
    }

    private async onTextEditEnd(
        target: IText | undefined,
        snap: { uid: string; props: Record<string, unknown> } | null
    ): Promise<void> {
        console.log('onTextEditEnd')
        if (this.disposed || !isTracked(target) || this.suppressEvents) return
        console.log('onTextEditEnd2')
        if (!target.text?.trim()) {
            console.log('onTextEditEnd empty')
            const data = serialize(target)
            await this.commit(
                'Remove empty text',
                [{t: 'remove', uids: [data.uid]}],
                [{t: 'add', objects: [data]}]
            )
            setTimeout(() => {
                this.canvas.remove(target)
                this.canvas.requestRenderAll()
            }, 200)

            return
        }
        // Finishing a brand-new box: commit it whole, or drop it if left empty.
        if (target === this.pendingText) {
            this.pendingText = null
            this.canvas.remove(target)
            this.broadcastInk(target.uid, null)
            if (!target.text?.trim()) {
                this.canvas.requestRenderAll()
                return
            }
            const data = serialize(target)
            await this.commit(
                'Add text',
                [{t: 'add', objects: [data]}],
                [{t: 'remove', uids: [data.uid]}]
            )
            const live = this.index.get(data.uid)
            if (live) this.canvas.setActiveObject(live)
            this.canvas.requestRenderAll()
            return
        }

        if (!snap) return

        // An existing box emptied out is noise — remove it rather than leave a ghost.

        const after = snapshotProps(target)
        const changes = diffProps(snap.props, after)
        if (!Object.keys(changes).length) return
        const inverse: Record<string, unknown> = {}
        for (const key of Object.keys(changes)) inverse[key] = snap.props[key]
        await this.commit(
            'Edit text',
            [{t: 'modify', changes: {[snap.uid]: changes}}],
            [{t: 'modify', changes: {[snap.uid]: inverse}}]
        )
    }

    /* ---- transforms (move / scale / rotate) ---- */

    private captureTransformSnapshot(): void {
        this.transformSnapshot.clear()
        for (const obj of this.canvas.getActiveObjects()) {
            if (isTracked(obj)) this.transformSnapshot.set(obj.uid, snapshotProps(obj))
        }
    }

    private async commitTransform(): Promise<void> {
        if (this.suppressEvents || !this.transformSnapshot.size) return
        const redo: Record<string, Record<string, unknown>> = {}
        const undo: Record<string, Record<string, unknown>> = {}

        for (const [id, before] of this.transformSnapshot) {
            const obj = this.index.get(id)
            if (!obj) continue
            const after = snapshotProps(obj)
            const changes = diffProps(before, after)
            if (!Object.keys(changes).length) continue
            redo[id] = changes
            const inverse: Record<string, unknown> = {}
            for (const key of Object.keys(changes)) inverse[key] = before[key]
            undo[id] = inverse
        }
        this.transformSnapshot.clear()
        if (!Object.keys(redo).length) return
        //ggggg
        await this.commitMyTransform('Transform', [{t: 'modify', changes: redo}], [{t: 'modify', changes: undo}])
    }

    /* ------------------------------------------------------------------ */
    /* Selection                                                           */

    /* ------------------------------------------------------------------ */

    private onSelectionChanged(): void {
        this.emitSelection()
        if (this.suppressEvents) return
        const uids = this.canvas.getActiveObjects().filter(isTracked).map((o) => o.uid)
        this.channel.post({type: 'selection', uids})
    }

    private emitSelection(): void {
        this.emit(
            'selection',
            this.canvas.getActiveObjects().filter(isTracked).map((o) => o.uid)
        )
        // The arrange controls depend on *which* objects are selected, not just how
        // many, so they refresh with the selection.
        this.emitLayers()
    }

    /**
     * Which style properties apply to the current selection.
     *
     * Uses exactly the same predicates as `styleToProps`, so a control is shown if
     * and only if changing it would actually produce a change. Flags are a union
     * across the selection, which is what makes a mixed rect+text selection offer
     * both sets while each property still lands only where it is meaningful.
     */
    selectionCapabilities(): SelectionCapabilities {
        const targets = this.canvas.getActiveObjects().filter(isTracked)
        const caps: SelectionCapabilities = {
            color: false,
            strokeWidth: false,
            fill: false,
            text: false
        }
        for (const obj of targets) {
            caps.color = true
            if (obj instanceof IText) {
                caps.text = true
                continue
            }
            caps.strokeWidth = true
            // A path or line has no enclosed interior, so an interior fill is a no-op.
            if (!(obj instanceof Path) && !(obj instanceof Line)) caps.fill = true
        }
        return caps
    }

    /**
     * Style values read back from the current selection, for the toolbar.
     *
     * Each property is read from the first selected object that actually supports
     * it, rather than from `targets[0]` alone — otherwise selecting a rect plus a
     * text box would show the rect's (nonexistent) font settings.
     */
    readSelectionStyle(): Partial<StyleState> | null {
        const targets = this.canvas.getActiveObjects().filter(isTracked)
        if (!targets.length) return null

        const first = targets[0]
        const raw = first.toObject() as Record<string, unknown>
        const isText = first instanceof IText

        // Prefer a non-text object for stroke/fill and a text object for fonts.
        const shape = targets.find((o) => !(o instanceof IText))
        const text = targets.find((o): o is Tracked & IText => o instanceof IText)
        const shapeRaw = (shape ?? first).toObject() as Record<string, unknown>
        const shapeDash = shapeRaw.strokeDashArray as number[] | null
        const fillable = shape && !(shape instanceof Path) && !(shape instanceof Line)

        return {
            stroke: (isText ? (raw.fill as string) : (raw.stroke as string)) || this.style.stroke,
            fill:
                fillable && typeof shapeRaw.fill === 'string' && shapeRaw.fill !== 'transparent'
                    ? (shapeRaw.fill as string)
                    : this.style.fill,
            fillEnabled:
                !!fillable &&
                typeof shapeRaw.fill === 'string' &&
                shapeRaw.fill !== 'transparent' &&
                shapeRaw.fill !== '',
            strokeWidth: (shapeRaw.strokeWidth as number) ?? this.style.strokeWidth,
            strokeStyle: !shapeDash || !shapeDash.length
                ? 'solid'
                : shapeDash[0] > shapeDash[1]
                    ? 'dashed'
                    : 'dotted',
            opacity: (raw.opacity as number) ?? 1,
            ...(text
                ? {
                    fontFamily: text.fontFamily,
                    fontSize: text.fontSize,
                    fontWeight: text.fontWeight as StyleState['fontWeight'],
                    fontStyle: text.fontStyle as StyleState['fontStyle']
                }
                : {})
        }
    }

    selectAll(): void {
        this.setTool('select')
        const objects = this.canvas.getObjects().filter(isTracked)
        if (!objects.length) return
        this.canvas.discardActiveObject()
        if (objects.length === 1) {
            this.canvas.setActiveObject(objects[0])
        } else {
            // ActiveSelection is created lazily by fabric via its own helper.
            void import('fabric').then(({ActiveSelection}) => {
                const sel = new ActiveSelection(objects, {canvas: this.canvas})
                this.canvas.setActiveObject(sel)
                this.canvas.requestRenderAll()
            })
        }
        this.canvas.requestRenderAll()
    }

    /* ------------------------------------------------------------------ */
    /* Live previews (uncommitted)                                         */

    /* ------------------------------------------------------------------ */
    private throttle(callback: () => void, delay: number) : any {
        let waiting = false;
        return () => {
            if (!waiting) {
                callback();
                waiting = true;
                setTimeout(() => {
                    waiting = false;
                }, delay);
            }
        };
    };
    /** Broadcast in-flight transforms so peers see objects move as you drag. */
    private broadcastLive(): void {

        //ggggg
        //return;
        if (this.suppressEvents) return
        const changes: Record<string, Record<string, unknown>> = {}
        for (const obj of this.canvas.getActiveObjects()) {
            if (!isTracked(obj)) continue
            // console.warn(obj)
            // const list = this.canvas.getObjects()
            // console.warn(list)
            changes[obj.uid] = snapshotProps(obj)
            // if ((obj as any).group) {
            //     changes[obj.uid]['top'] = (obj as any).group.top + obj.top
            //     changes[obj.uid]['left'] = (obj as any).group.left + obj.left
            //     console.log(changes)
            // }
        }
        //console.error(changes)
        if (Object.keys(changes).length)  this.channel.post({type: 'live', changes})
        // if (Object.keys(changes).length) {
        //     const fn1 = function ( ){
        //         this.channel.post({type: 'live', changes})
        //     }
        //   // const fn1 =
        //     this.throttle(fn1, 1000)
        // }
    }

    private lastInkAt = 0

    private broadcastInk(strokeId: string, path: SerializedObject | null): void {
        // Throttle: a draft shape update fires on every pointermove.
        const now = performance.now()
        if (path && now - this.lastInkAt < 30) return
        this.lastInkAt = now
        this.channel.post({type: 'ink', strokeId, path})
    }

    private lastCursorAt = 0

    private broadcastCursor(scene: Point): void {
        const now = performance.now()
        if (now - this.lastCursorAt < 50) return
        this.lastCursorAt = now
        this.channel.post({
            type: 'cursor',
            x: scene.x,
            y: scene.y,
            tool: this.tool
        })
    }

    /* ------------------------------------------------------------------ */
    /* Sync inbound                                                        */

    /* ------------------------------------------------------------------ */

    private bindSync(): void {
        this.unsubscribeSync = this.channel.onMessage((msg) => void this.handleMessage(msg))
        //this.channel.post({ type: 'hello' })
    }

    public async handleMessage(msg: SyncMessage): Promise<void> {
        if (msg.type != 'cursor' && msg.type != 'ping' && msg.type != 'selection') {
            //gggg
            //console.error(msg)
            this.setTool('pan')
        }
        switch (msg.type) {
            case 'commit':
                await this.applyOps(msg.entry.redo)
                this.history.push(msg.entry)
                break

            case 'history':
                await this.applyOps(msg.ops)
                this.history.acknowledgeRemote(msg.direction, msg.entryId)
                this.refreshSelectionAfterHistory()
                break

            case 'live':
                await this.applyOps([{t: 'modify', changes: msg.changes}])
                break

            case 'ink':
                this.renderRemoteInk(msg.peer, msg.strokeId, msg.path)
                break

            case 'viewport':

                // Viewport is shared, matching "sync everything including viewport".
                //this.setViewport(msg.vpt)
                break

            case 'theme':
                this.emit('theme', msg.theme)
                break

            case 'hello':
                // Whoever holds objects answers; ties are harmless (identical payload).
                this.channel.post({
                    type: 'welcome',
                    to: msg.peer,
                    objects: serializeAll(this.documentObjects()),
                    vpt: [...this.canvas.viewportTransform] as ViewportMatrix,
                    theme: this.theme
                })
                break

            case 'welcome': {
                //if (msg.to !== this.peerId) break
                // Without `force` this is a peer's advisory answer, which must not
                // overwrite work already on this canvas. With it, the sender is the
                // authoritative server and its state wins.
                if (this.index.size && !msg.force) break
                await this.applyOps([{t: 'replace', objects: msg.objects}])
                this.setViewport(msg.vpt)
                // this.emit('theme', msg.theme)
                // A server snapshot is a new baseline, not an edit: local history entries
                // describe ops against a document that no longer exists, so undoing into
                // them would apply reverse ops to unrelated objects. Dropping the stack
                // is the only state that stays consistent.
                if (msg.force) this.history.reset()
                break
            }
        }
        this.emit('peer', msg)
    }

    /**
     * Render another tab's in-progress stroke as a non-interactive ghost. These
     * objects deliberately live outside `index` so they cannot leak into history,
     * exports, or op application.
     */
    private renderRemoteInk(peer: string, strokeId: string, data: SerializedObject | null): void {
        const key = `${peer}:${strokeId}`
        const existing = this.remoteInk.get(key)
        if (existing) {
            this.canvas.remove(existing)
            this.remoteInk.delete(key)
        }
        if (!data) {
            this.canvas.requestRenderAll()
            return
        }
        void deserialize([data]).then(([obj]) => {
            if (!obj || this.disposed) return
            obj.selectable = false
            obj.evented = false
            obj.opacity = (obj.opacity ?? 1) * 0.7
            this.remoteInk.set(key, obj)
            this.canvas.add(obj)
            this.canvas.requestRenderAll()
        })
    }

    /** Clear any ghosts left behind by a tab that closed mid-stroke. */
    dropPeerInk(peer: string): void {
        for (const [key, obj] of [...this.remoteInk]) {
            if (!key.startsWith(`${peer}:`)) continue
            this.canvas.remove(obj)
            this.remoteInk.delete(key)
        }
        this.canvas.requestRenderAll()
    }

    /** Objects currently in the document, for the layer count readout. */
    get objectCount(): number {
        return this.index.size
    }

    /** Lookup used by the presence overlay to outline remote selections. */
    boundsOf(uidValue: string): { left: number; top: number; width: number; height: number } | null {
        const obj = this.index.get(uidValue)
        if (!obj) return null
        const r = obj.getBoundingRect()
        return r
    }
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */

/* ------------------------------------------------------------------ */

export function clampZoom(zoom: number): number {
    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

const LAYER_LABELS: Record<LayerAction, string> = {
    front: 'Bring to front',
    forward: 'Bring forward',
    backward: 'Send backward',
    back: 'Send to back'
}

/**
 * Compute the new bottom-to-top order for a layer action.
 *
 * Returns `null` when the move would be a no-op (the selection is already at
 * that edge), which is how the caller avoids pushing an empty history entry.
 *
 * The one-step variants swap across *unselected* neighbours only, so a
 * multi-object selection slides as a block and keeps its internal order instead
 * of collapsing together.
 */
function reorderUids(
    order: string[],
    action: LayerAction,
    selected: Set<string>
): string[] | null {
    const next = [...order]

    if (action === 'front' || action === 'back') {
        const picked = next.filter((id) => selected.has(id))
        const rest = next.filter((id) => !selected.has(id))
        const result = action === 'front' ? [...rest, ...picked] : [...picked, ...rest]
        return sameOrder(order, result) ? null : result
    }

    if (action === 'forward') {
        // Top-down, so the topmost member moves first and the block stays intact.
        for (let i = next.length - 2; i >= 0; i--) {
            if (selected.has(next[i]) && !selected.has(next[i + 1])) {
                ;[next[i], next[i + 1]] = [next[i + 1], next[i]]
            }
        }
    } else {
        for (let i = 1; i < next.length; i++) {
            if (selected.has(next[i]) && !selected.has(next[i - 1])) {
                ;[next[i], next[i - 1]] = [next[i - 1], next[i]]
            }
        }
    }
    return sameOrder(order, next) ? null : next
}

function sameOrder(a: string[], b: string[]): boolean {
    return a.length === b.length && a.every((id, i) => id === b[i])
}

/**
 * Apply an alpha to a colour, for the free-drawing brush.
 *
 * Fabric brushes have no opacity property — they paint the wet-ink layer with a
 * flat colour — so translucency has to live in the colour itself. Handles the
 * `#rgb`/`#rrggbb` swatches and the `rgb()` values a colour input can produce;
 * anything else is returned untouched rather than mangled.
 */
export function withAlpha(color: string, opacity: number): string {
    const alpha = Math.min(1, Math.max(0, opacity))
    if (alpha >= 1) return color

    const hex = color.trim()
    const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(hex)
    const long = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
    if (short) {
        const [, r, g, b] = short
        return `rgba(${parseInt(r + r, 16)}, ${parseInt(g + g, 16)}, ${parseInt(b + b, 16)}, ${alpha})`
    }
    if (long) {
        const [, r, g, b] = long
        return `rgba(${parseInt(r, 16)}, ${parseInt(g, 16)}, ${parseInt(b, 16)}, ${alpha})`
    }
    const rgb = /^rgba?\(([^)]+)\)$/i.exec(hex)
    if (rgb) {
        const [r, g, b] = rgb[1].split(',').map((v) => v.trim())
        return `rgba(${r}, ${g}, ${b}, ${alpha})`
    }
    return color
}

export function dashArrayFor(
    style: StyleState['strokeStyle'],
    width: number
): number[] | null {
    const w = Math.max(width, 1)
    if (style === 'dashed') return [w * 3, w * 2]
    if (style === 'dotted') return [w * 0.1, w * 2]
    return null
}

/** Accept both our own export shape and a bare array of fabric objects. */
function extractObjects(parsed: unknown): SerializedObject[] | null {
    if (Array.isArray(parsed)) return parsed as SerializedObject[]
    if (parsed && typeof parsed === 'object') {
        const objects = (parsed as { objects?: unknown }).objects
        if (Array.isArray(objects)) return objects as SerializedObject[]
    }
    return null
}

/** Themed control handles, applied once per theme change. */
const FabricDefaults = {
    apply(accent: string, theme: 'light' | 'dark') {
        void import('fabric').then(({InteractiveFabricObject}) => {
            InteractiveFabricObject.ownDefaults = {
                ...InteractiveFabricObject.ownDefaults,
                cornerColor: theme === 'dark' ? '#1f2937' : '#ffffff',
                cornerStrokeColor: accent,
                borderColor: accent,
                cornerSize: 10,
                touchCornerSize: 28,
                transparentCorners: false,
                cornerStyle: 'circle',
                borderScaleFactor: 1.5,
                padding: 2
            }
        })
    }
}
