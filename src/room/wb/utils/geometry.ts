import type { AnchorSide, BoardObject, ConnectorObject, FrameObject } from '../types/whiteboard'

export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Generate a compact random ID
 */
export function uid(prefix = 'obj'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`
}

const ADJECTIVES = [
  'Swift', 'Cosmic', 'Vivid', 'Nimble', 'Lunar', 'Solar', 'Breezy', 'Clever',
  'Radiant', 'Mellow', 'Electric', 'Amber', 'Azure', 'Velvet', 'Crisp', 'Pixel'
]
const ANIMALS = [
  'Fox', 'Falcon', 'Otter', 'Panda', 'Lynx', 'Dolphin', 'Koala', 'Heron',
  'Toucan', 'Badger', 'Tiger', 'Owl', 'Finch', 'Wolf', 'Gecko', 'Crane'
]
const USER_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#10b981', '#06b6d4',
  '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#ec4899', '#14b8a6'
]

export function generateRandomUser() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)]
  const color = USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)]
  return {
    id: uid('usr'),
    name: `${adj} ${animal}`,
    color
  }
}

/**
 * Rotate a point (px, py) around origin (ox, oy) by angleDeg
 */
export function rotatePoint(px: number, py: number, ox: number, oy: number, angleDeg: number) {
  if (!angleDeg) return { x: px, y: py }
  const rad = (angleDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const dx = px - ox
  const dy = py - oy
  return {
    x: ox + dx * cos - dy * sin,
    y: oy + dx * sin + dy * cos
  }
}

/**
 * Compute axis-aligned bounding box in world coordinates for any BoardObject
 */
export function getObjectWorldBounds(obj: BoardObject, allObjectsMap?: Map<string, BoardObject>): BoundingBox {
  if (obj.type === 'connector') {
    const pts = getConnectorPoints(obj, allObjectsMap)
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (let i = 0; i < pts.length; i += 2) {
      const px = pts[i]
      const py = pts[i + 1]
      if (px < minX) minX = px
      if (py < minY) minY = py
      if (px > maxX) maxX = px
      if (py > maxY) maxY = py
    }
    if (!isFinite(minX)) {
      return { x: obj.x, y: obj.y, width: 40, height: 40 }
    }
    const pad = 8
    return {
      x: minX - pad,
      y: minY - pad,
      width: Math.max(16, maxX - minX + pad * 2),
      height: Math.max(16, maxY - minY + pad * 2)
    }
  }

  if (obj.type === 'pen' || obj.type === 'brush' || obj.type === 'line') {
    const pts = obj.points
    if (!pts || pts.length < 2) {
      return { x: obj.x, y: obj.y, width: Math.max(10, obj.width), height: Math.max(10, obj.height) }
    }
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (let i = 0; i < pts.length; i += 2) {
      const worldPt = rotatePoint(obj.x + pts[i], obj.y + pts[i + 1], obj.x, obj.y, obj.rotation || 0)
      if (worldPt.x < minX) minX = worldPt.x
      if (worldPt.y < minY) minY = worldPt.y
      if (worldPt.x > maxX) maxX = worldPt.x
      if (worldPt.y > maxY) maxY = worldPt.y
    }
    const pad = Math.max(4, (obj.strokeWidth || 2) / 2)
    return {
      x: minX - pad,
      y: minY - pad,
      width: Math.max(8, maxX - minX + pad * 2),
      height: Math.max(8, maxY - minY + pad * 2)
    }
  }

  // Standard rectangular box (rectangle, ellipse, diamond, triangle, card, text)
  const w = Math.max(10, obj.width)
  const h = Math.max(10, obj.height)
  if (!obj.rotation) {
    return { x: obj.x, y: obj.y, width: w, height: h }
  }

  const corners = [
    rotatePoint(obj.x, obj.y, obj.x, obj.y, obj.rotation),
    rotatePoint(obj.x + w, obj.y, obj.x, obj.y, obj.rotation),
    rotatePoint(obj.x + w, obj.y + h, obj.x, obj.y, obj.rotation),
    rotatePoint(obj.x, obj.y + h, obj.x, obj.y, obj.rotation)
  ]
  const xs = corners.map((c) => c.x)
  const ys = corners.map((c) => c.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  }
}

/**
 * Check if two bounding boxes intersect
 */
export function boxesIntersect(a: BoundingBox, b: BoundingBox): boolean {
  return !(
    a.x + a.width < b.x ||
    b.x + b.width < a.x ||
    a.y + a.height < b.y ||
    b.y + b.height < a.y
  )
}

/**
 * Check if an object can be connected by a Smart Connector
 */
export function isConnectableObject(obj: BoardObject): boolean {
  return (
    obj.type === 'rectangle' ||
    obj.type === 'ellipse' ||
    obj.type === 'diamond' ||
    obj.type === 'triangle' ||
    obj.type === 'card' ||
    obj.type === 'text'
  )
}

/**
 * Get the 4 cardinal anchor points (and center) of a connectable object in world space,
 * respecting object rotation around (obj.x, obj.y).
 */
export function getObjectAnchors(obj: BoardObject): Record<AnchorSide, { x: number; y: number }> {
  const w = Math.max(10, obj.width)
  const h = Math.max(10, obj.height)
  const rot = obj.rotation || 0

  let localTop = { x: obj.x + w / 2, y: obj.y }
  let localRight = { x: obj.x + w, y: obj.y + h / 2 }
  let localBottom = { x: obj.x + w / 2, y: obj.y + h }
  let localLeft = { x: obj.x, y: obj.y + h / 2 }
  const localCenter = { x: obj.x + w / 2, y: obj.y + h / 2 }

  if (obj.type === 'triangle') {
    // Triangle vertices: top-mid (w/2, 0), bottom-right (w, h), bottom-left (0, h)
    // Right & Left anchors sit nicely on the slanted edges midpoints: (0.75*w, 0.5*h) and (0.25*w, 0.5*h)
    localTop = { x: obj.x + w / 2, y: obj.y }
    localRight = { x: obj.x + w * 0.75, y: obj.y + h * 0.5 }
    localBottom = { x: obj.x + w / 2, y: obj.y + h }
    localLeft = { x: obj.x + w * 0.25, y: obj.y + h * 0.5 }
  }

  return {
    top: rotatePoint(localTop.x, localTop.y, obj.x, obj.y, rot),
    right: rotatePoint(localRight.x, localRight.y, obj.x, obj.y, rot),
    bottom: rotatePoint(localBottom.x, localBottom.y, obj.x, obj.y, rot),
    left: rotatePoint(localLeft.x, localLeft.y, obj.x, obj.y, rot),
    center: rotatePoint(localCenter.x, localCenter.y, obj.x, obj.y, rot)
  }
}

/**
 * Pick the best anchor side between two connectable objects or towards a target point
 */
export function findNearestAnchor(
  obj: BoardObject,
  targetPoint: { x: number; y: number }
): { side: AnchorSide; point: { x: number; y: number }; distance: number } {
  const anchors = getObjectAnchors(obj)
  const sides: AnchorSide[] = ['top', 'right', 'bottom', 'left']
  let bestSide: AnchorSide = 'right'
  let bestPt = anchors.right
  let bestDist = Infinity

  for (const side of sides) {
    const pt = anchors[side]
    const d = Math.hypot(pt.x - targetPoint.x, pt.y - targetPoint.y)
    if (d < bestDist) {
      bestDist = d
      bestSide = side
      bestPt = pt
    }
  }

  return { side: bestSide, point: bestPt, distance: bestDist }
}

/**
 * Compute world-space polyline / curve points for a Smart Connector
 */
export function getConnectorPoints(
  conn: ConnectorObject,
  objectsMap?: Map<string, BoardObject>
): number[] {
  let start = { ...conn.startPoint }
  let end = { ...conn.endPoint }
  let startSide: AnchorSide = conn.fromAnchor || 'right'
  let endSide: AnchorSide = conn.toAnchor || 'left'

  const fromObj = conn.fromId && objectsMap ? objectsMap.get(conn.fromId) : undefined
  const toObj = conn.toId && objectsMap ? objectsMap.get(conn.toId) : undefined

  if (fromObj && toObj) {
    // Dynamically pick best facing anchors if auto or keep chosen anchor if valid
    const fromAnchors = getObjectAnchors(fromObj)
    const toAnchors = getObjectAnchors(toObj)
    if (conn.fromAnchor && conn.fromAnchor !== 'center') {
      start = fromAnchors[conn.fromAnchor]
      startSide = conn.fromAnchor
    } else {
      const bestFrom = findNearestAnchor(fromObj, toAnchors.center)
      start = bestFrom.point
      startSide = bestFrom.side
    }

    if (conn.toAnchor && conn.toAnchor !== 'center') {
      end = toAnchors[conn.toAnchor]
      endSide = conn.toAnchor
    } else {
      const bestTo = findNearestAnchor(toObj, start)
      end = bestTo.point
      endSide = bestTo.side
    }
  } else if (fromObj) {
    const fromAnchors = getObjectAnchors(fromObj)
    if (conn.fromAnchor && conn.fromAnchor !== 'center') {
      start = fromAnchors[conn.fromAnchor]
      startSide = conn.fromAnchor
    } else {
      const bestFrom = findNearestAnchor(fromObj, end)
      start = bestFrom.point
      startSide = bestFrom.side
    }
  } else if (toObj) {
    const toAnchors = getObjectAnchors(toObj)
    if (conn.toAnchor && conn.toAnchor !== 'center') {
      end = toAnchors[conn.toAnchor]
      endSide = conn.toAnchor
    } else {
      const bestTo = findNearestAnchor(toObj, start)
      end = bestTo.point
      endSide = bestTo.side
    }
  }

  if (!conn.curved) {
    return [start.x, start.y, end.x, end.y]
  }

  // Smooth smart curved control points based on anchor normal directions
  const dist = Math.hypot(end.x - start.x, end.y - start.y)
  const offset = Math.min(140, Math.max(36, dist * 0.38))

  const dirVec = (side: AnchorSide) => {
    switch (side) {
      case 'top': return { x: 0, y: -1 }
      case 'bottom': return { x: 0, y: 1 }
      case 'left': return { x: -1, y: 0 }
      case 'right': return { x: 1, y: 0 }
      default: return { x: 0, y: 0 }
    }
  }

  const d1 = fromObj ? dirVec(startSide) : { x: (end.x - start.x) / (dist || 1), y: (end.y - start.y) / (dist || 1) }
  const d2 = toObj ? dirVec(endSide) : { x: (start.x - end.x) / (dist || 1), y: (start.y - end.y) / (dist || 1) }

  const cp1 = { x: start.x + d1.x * offset, y: start.y + d1.y * offset }
  const cp2 = { x: end.x + d2.x * offset, y: end.y + d2.y * offset }

  // Sample cubic bezier into smooth polyline so Konva v-arrow renders exact arrowheads at both ends!
  const steps = 20
  const pts: number[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const mt = 1 - t
    const x =
      mt * mt * mt * start.x +
      3 * mt * mt * t * cp1.x +
      3 * mt * t * t * cp2.x +
      t * t * t * end.x
    const y =
      mt * mt * mt * start.y +
      3 * mt * mt * t * cp1.y +
      3 * mt * t * t * cp2.y +
      t * t * t * end.y
    pts.push(x, y)
  }
  return pts
}

export function cloneObject<T>(val: T): T {
  return JSON.parse(JSON.stringify(val))
}


// ============================================================================
// Frames
// ============================================================================

/** Title label metrics. The title keeps a readable on-screen size when zoomed out. */
export function frameTitleMetrics(scale: number) {
  const size = Math.min(64, Math.max(14, 14 / Math.max(0.05, scale)))
  const height = Math.round(size * 1.5)
  const gap = Math.round(size * 0.25)
  return { size, height, gap, offset: height + gap }
}

function centerOf(b: BoundingBox) {
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

/** True when the centre of `obj` lies inside `frame` (a frame never contains itself). */
export function frameContainsObject(
  frame: FrameObject,
  obj: BoardObject,
  map?: Map<string, BoardObject>
): boolean {
  if (obj.id === frame.id) return false
  // A frame can only sit inside a strictly larger frame (prevents containment cycles)
  if (obj.type === 'frame' && obj.width * obj.height >= frame.width * frame.height) return false
  const c = centerOf(getObjectWorldBounds(obj, map))
  return (
    c.x >= frame.x && c.x <= frame.x + frame.width && c.y >= frame.y && c.y <= frame.y + frame.height
  )
}

/**
 * Everything that travels with the given root objects when they are moved:
 * all objects (transitively through nested frames) inside any root frame.
 * Roots themselves are never returned.
 */
export function getFrameDescendants(
  rootIds: string[],
  objects: BoardObject[],
  map?: Map<string, BoardObject>
): BoardObject[] {
  const byId = map ?? new Map(objects.map((o) => [o.id, o]))
  const roots = new Set(rootIds)
  const found = new Map<string, BoardObject>()
  const visitedFrames = new Set<string>()
  const queue: FrameObject[] = []

  for (const id of rootIds) {
    const o = byId.get(id)
    if (o && o.type === 'frame') queue.push(o)
  }

  while (queue.length > 0) {
    const frame = queue.shift()!
    if (visitedFrames.has(frame.id)) continue
    visitedFrames.add(frame.id)
    for (const o of objects) {
      if (roots.has(o.id) || found.has(o.id)) continue
      if (!frameContainsObject(frame, o, byId)) continue
      found.set(o.id, o)
      if (o.type === 'frame') queue.push(o)
    }
  }
  return Array.from(found.values())
}

/**
 * Render order for the board: frames first (outer frames before the frames nested inside
 * them, then by zIndex), then every other object by zIndex. Frames therefore always sit
 * behind normal content.
 */
export function layerObjects(sorted: BoardObject[]): BoardObject[] {
  const frames = sorted.filter((o): o is FrameObject => o.type === 'frame')
  if (frames.length === 0) return sorted
  const others = sorted.filter((o) => o.type !== 'frame')

  const depth = new Map<string, number>()
  for (const f of frames) {
    let d = 0
    for (const g of frames) {
      if (g.id !== f.id && frameContainsObject(g, f)) d++
    }
    depth.set(f.id, d)
  }
  const orderedFrames = [...frames].sort(
    (a, b) => (depth.get(a.id)! - depth.get(b.id)!) || ((a.zIndex || 0) - (b.zIndex || 0))
  )
  return [...orderedFrames, ...others]
}

/**
 * Whether a point-sized eraser box touches the frame's outline or title strip
 * (the empty interior of a frame is NOT erasable, so you can clean up inside it safely).
 */
export function frameOutlineHit(frame: BoundingBox, hit: BoundingBox, titleOffset: number, inset = 2): boolean {
  const titleStrip = { x: frame.x, y: frame.y - titleOffset, width: frame.width, height: titleOffset }
  if (boxesIntersect(hit, titleStrip)) return true
  if (!boxesIntersect(hit, frame)) return false
  const inner = {
    x: frame.x + inset,
    y: frame.y + inset,
    width: Math.max(0, frame.width - inset * 2),
    height: Math.max(0, frame.height - inset * 2)
  }
  const containedInInner =
    hit.x >= inner.x &&
    hit.y >= inner.y &&
    hit.x + hit.width <= inner.x + inner.width &&
    hit.y + hit.height <= inner.y + inner.height
  return !containedInInner
}

/** Next unused "Frame N" title. */
export function nextFrameTitle(objects: BoardObject[]): string {
  let max = 0
  for (const o of objects) {
    if (o.type !== 'frame') continue
    const m = /^Frame (\d+)$/.exec(o.title || '')
    if (m) max = Math.max(max, parseInt(m[1], 10))
  }
  const frames = objects.filter((o) => o.type === 'frame').length
  return `Frame ${Math.max(max, frames) + 1}`
}
