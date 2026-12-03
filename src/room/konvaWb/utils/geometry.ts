import type {
  WhiteboardElement,
  ConnectorAnchorSide,
  ConnectorRouteType
} from '../types/whiteboard'

export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

export interface AnchorPort {
  side: Exclude<ConnectorAnchorSide, 'auto'>
  x: number
  y: number
  nx: number // Outward normal X (-1, 0, 1)
  ny: number // Outward normal Y (-1, 0, 1)
}

function rotatePoint(px: number, py: number, cx: number, cy: number, angleDeg: number) {
  if (!angleDeg) return { x: px, y: py }
  const rad = (angleDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const dx = px - cx
  const dy = py - cy
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos
  }
}

/**
 * Computes the axis-aligned world-space bounding box of any WhiteboardElement,
 * accounting for x, y, scaleX, scaleY, rotation, and point arrays.
 */
export function getElementBounds(el: WhiteboardElement): BoundingBox {
  const sx = el.scaleX ?? 1
  const sy = el.scaleY ?? 1
  const rot = el.rotation ?? 0

  if (
    el.type === 'pen' ||
    el.type === 'brush' ||
    el.type === 'smart-connector' ||
    el.type === 'line'
  ) {
    const pts = el.points
    if (!pts || pts.length < 2) {
      return { x: el.x, y: el.y, width: 10, height: 10 }
    }
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (let i = 0; i < pts.length; i += 2) {
      const lx = pts[i] * sx
      const ly = pts[i + 1] * sy
      const world = rotatePoint(el.x + lx, el.y + ly, el.x, el.y, rot)
      if (world.x < minX) minX = world.x
      if (world.y < minY) minY = world.y
      if (world.x > maxX) maxX = world.x
      if (world.y > maxY) maxY = world.y
    }
    const pad = Math.max(4, (el.strokeWidth || 2) / 2)
    return {
      x: minX - pad,
      y: minY - pad,
      width: Math.max(8, maxX - minX + pad * 2),
      height: Math.max(8, maxY - minY + pad * 2)
    }
  }

  // BoxElement or TextElement (anchored at top-left el.x, el.y before rotation around el.x, el.y)
  const w = (el.width || 100) * sx
  const h = (el.height || 60) * sy
  const corners = [
    rotatePoint(el.x, el.y, el.x, el.y, rot),
    rotatePoint(el.x + w, el.y, el.x, el.y, rot),
    rotatePoint(el.x + w, el.y + h, el.x, el.y, rot),
    rotatePoint(el.x, el.y + h, el.x, el.y, rot)
  ]
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const c of corners) {
    if (c.x < minX) minX = c.x
    if (c.y < minY) minY = c.y
    if (c.x > maxX) maxX = c.x
    if (c.y > maxY) maxY = c.y
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(4, maxX - minX),
    height: Math.max(4, maxY - minY)
  }
}

export function boxesIntersect(a: BoundingBox, b: BoundingBox): boolean {
  return !(
    a.x + a.width < b.x ||
    b.x + b.width < a.x ||
    a.y + a.height < b.y ||
    b.y + b.height < a.y
  )
}

export function getCombinedBounds(elements: WhiteboardElement[]): BoundingBox | null {
  if (!elements.length) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const el of elements) {
    const b = getElementBounds(el)
    if (b.x < minX) minX = b.x
    if (b.y < minY) minY = b.y
    if (b.x + b.width > maxX) maxX = b.x + b.width
    if (b.y + b.height > maxY) maxY = b.y + b.height
  }
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  }
}

export function distanceToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(px - x1, py - y1)
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq
  t = Math.max(0, Math.min(1, t))
  const projX = x1 + t * dx
  const projY = y1 + t * dy
  return Math.hypot(px - projX, py - projY)
}

/**
 * Checks whether a world-space point (wx, wy) with eraser radius hits an element.
 */
export function hitTestElementAtPoint(
  el: WhiteboardElement,
  wx: number,
  wy: number,
  radius = 12
): boolean {
  const bounds = getElementBounds(el)
  const expanded: BoundingBox = {
    x: bounds.x - radius,
    y: bounds.y - radius,
    width: bounds.width + radius * 2,
    height: bounds.height + radius * 2
  }
  if (
    wx < expanded.x ||
    wx > expanded.x + expanded.width ||
    wy < expanded.y ||
    wy > expanded.y + expanded.height
  ) {
    return false
  }

  if (
    el.type === 'pen' ||
    el.type === 'brush' ||
    el.type === 'smart-connector' ||
    el.type === 'line'
  ) {
    const pts = el.points
    const sx = el.scaleX ?? 1
    const sy = el.scaleY ?? 1
    const rot = el.rotation ?? 0
    const threshold = radius + (el.strokeWidth || 3) / 2
    for (let i = 0; i < pts.length - 2; i += 2) {
      const p1 = rotatePoint(el.x + pts[i] * sx, el.y + pts[i + 1] * sy, el.x, el.y, rot)
      const p2 = rotatePoint(el.x + pts[i + 2] * sx, el.y + pts[i + 3] * sy, el.x, el.y, rot)
      if (distanceToSegment(wx, wy, p1.x, p1.y, p2.x, p2.y) <= threshold) {
        return true
      }
    }
    return false
  }

  return true
}

export function isConnectableElement(el: WhiteboardElement): boolean {
  return (
    el.type === 'card' ||
    el.type === 'rectangle' ||
    el.type === 'ellipse' ||
    el.type === 'diamond' ||
    el.type === 'triangle' ||
    el.type === 'text'
  )
}

export function getShapeCenter(el: WhiteboardElement): { x: number; y: number } {
  const b = getElementBounds(el)
  return {
    x: b.x + b.width / 2,
    y: b.y + b.height / 2
  }
}

/**
 * Returns the 4 cardinal smart anchor ports (top, right, bottom, left) of a shape in world space,
 * accurately respecting true geometry (e.g., sloped midpoints on triangles) and rotation.
 */
export function getShapeAnchorPorts(el: WhiteboardElement, gap = 3): AnchorPort[] {
  if (
    el.type === 'card' ||
    el.type === 'rectangle' ||
    el.type === 'ellipse' ||
    el.type === 'diamond' ||
    el.type === 'triangle' ||
    el.type === 'text'
  ) {
    const sx = el.scaleX ?? 1
    const sy = el.scaleY ?? 1
    const w = (el.width || 100) * sx
    const h = (el.height || 60) * sy
    const rot = el.rotation ?? 0

    // Local coordinates relative to (el.x, el.y) before rotation
    let localPorts: Array<{
      side: Exclude<ConnectorAnchorSide, 'auto'>
      lx: number
      ly: number
      nx: number
      ny: number
    }>

    if (el.type === 'triangle') {
      // Triangle vertices: top (w/2, 0), bottom-right (w, h), bottom-left (0, h)
      // Right edge midpoint is (0.75 * w, 0.5 * h), left edge midpoint is (0.25 * w, 0.5 * h)
      localPorts = [
        { side: 'top', lx: w / 2, ly: -gap, nx: 0, ny: -1 },
        { side: 'right', lx: w * 0.75 + gap, ly: h / 2, nx: 1, ny: 0 },
        { side: 'bottom', lx: w / 2, ly: h + gap, nx: 0, ny: 1 },
        { side: 'left', lx: w * 0.25 - gap, ly: h / 2, nx: -1, ny: 0 }
      ]
    } else {
      localPorts = [
        { side: 'top', lx: w / 2, ly: -gap, nx: 0, ny: -1 },
        { side: 'right', lx: w + gap, ly: h / 2, nx: 1, ny: 0 },
        { side: 'bottom', lx: w / 2, ly: h + gap, nx: 0, ny: 1 },
        { side: 'left', lx: -gap, ly: h / 2, nx: -1, ny: 0 }
      ]
    }

    const rad = (rot * Math.PI) / 180
    const cos = Math.cos(rad)
    const sin = Math.sin(rad)

    return localPorts.map((p) => {
      const worldPt = rotatePoint(el.x + p.lx, el.y + p.ly, el.x, el.y, rot)
      const rnx = p.nx * cos - p.ny * sin
      const rny = p.nx * sin + p.ny * cos
      // Snap rotated normal to dominant cardinal axis so orthogonal routing stays crisp
      const dominantHorizontal = Math.abs(rnx) >= Math.abs(rny)
      return {
        side: p.side,
        x: worldPt.x,
        y: worldPt.y,
        nx: dominantHorizontal ? (rnx >= 0 ? 1 : -1) : 0,
        ny: dominantHorizontal ? 0 : rny >= 0 ? 1 : -1
      }
    })
  }

  const b = getElementBounds(el)
  return [
    { side: 'top', x: b.x + b.width / 2, y: b.y - gap, nx: 0, ny: -1 },
    { side: 'right', x: b.x + b.width + gap, y: b.y + b.height / 2, nx: 1, ny: 0 },
    { side: 'bottom', x: b.x + b.width / 2, y: b.y + b.height + gap, nx: 0, ny: 1 },
    { side: 'left', x: b.x - gap, y: b.y + b.height / 2, nx: -1, ny: 0 }
  ]
}

export function getAnchorPortForSide(
  el: WhiteboardElement,
  side: ConnectorAnchorSide | null | undefined,
  towardX: number,
  towardY: number
): AnchorPort {
  const ports = getShapeAnchorPorts(el)
  if (side && side !== 'auto') {
    const found = ports.find((p) => p.side === side)
    if (found) return found
  }
  return pickAutoAnchorPort(el, towardX, towardY)
}

/**
 * Automatically selects the best cardinal port on `el` facing `(towardX, towardY)`.
 */
export function pickAutoAnchorPort(
  el: WhiteboardElement,
  towardX: number,
  towardY: number
): AnchorPort {
  const b = getElementBounds(el)
  const cx = b.x + b.width / 2
  const cy = b.y + b.height / 2
  const dx = towardX - cx
  const dy = towardY - cy
  const ports = getShapeAnchorPorts(el)

  // Normalize by aspect ratio so wide rectangles prefer top/bottom appropriately
  const normX = dx / Math.max(24, b.width / 2)
  const normY = dy / Math.max(24, b.height / 2)

  let desiredSide: Exclude<ConnectorAnchorSide, 'auto'>
  if (Math.abs(normX) >= Math.abs(normY)) {
    desiredSide = dx >= 0 ? 'right' : 'left'
  } else {
    desiredSide = dy >= 0 ? 'bottom' : 'top'
  }

  return ports.find((p) => p.side === desiredSide) ?? ports[0]
}

/**
 * Finds if `(wx, wy)` is close to one of a shape's 4 anchor ports, or inside the shape body.
 * If near a specific port dot, returns that explicit port side; if inside the shape body, returns `'auto'`.
 */
export function detectSnapTargetPort(
  elements: WhiteboardElement[],
  wx: number,
  wy: number,
  portSnapRadius = 18,
  excludeElementId?: string
): {
  element: WhiteboardElement
  anchor: ConnectorAnchorSide
  port: AnchorPort
} | null {
  // 1. Check explicit port proximity first (highest priority so user can pick exact port!)
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i]
    if (el.id === excludeElementId || !isConnectableElement(el)) continue
    const ports = getShapeAnchorPorts(el)
    let bestPort: AnchorPort | null = null
    let bestDist = portSnapRadius
    for (const p of ports) {
      const d = Math.hypot(wx - p.x, wy - p.y)
      if (d <= bestDist) {
        bestDist = d
        bestPort = p
      }
    }
    if (bestPort) {
      return {
        element: el,
        anchor: bestPort.side,
        port: bestPort
      }
    }
  }

  // 2. Check shape body hit -> auto-route from best facing side
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i]
    if (el.id === excludeElementId || !isConnectableElement(el)) continue
    const b = getElementBounds(el)
    const pad = 8
    if (
      wx >= b.x - pad &&
      wx <= b.x + b.width + pad &&
      wy >= b.y - pad &&
      wy <= b.y + b.height + pad
    ) {
      const autoPort = pickAutoAnchorPort(el, wx, wy)
      return {
        element: el,
        anchor: 'auto',
        port: autoPort
      }
    }
  }

  return null
}

/**
 * Deduplicates consecutive near-identical points in a flat [x0, y0, x1, y1, ...] array
 * and removes collinear intermediate points so Konva arrows always point cleanly.
 */
function simplifyOrthogonalPoints(pts: number[]): number[] {
  if (pts.length <= 4) return pts
  const deduped: Array<{ x: number; y: number }> = []
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i]
    const y = pts[i + 1]
    const prev = deduped[deduped.length - 1]
    if (!prev || Math.hypot(x - prev.x, y - prev.y) > 0.5) {
      deduped.push({ x, y })
    }
  }
  if (deduped.length <= 2) {
    return pts.slice(0, 4)
  }

  const cleaned: Array<{ x: number; y: number }> = [deduped[0]]
  for (let i = 1; i < deduped.length - 1; i++) {
    const a = cleaned[cleaned.length - 1]
    const b = deduped[i]
    const c = deduped[i + 1]
    const collinearX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5
    const collinearY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5
    if (!collinearX && !collinearY) {
      cleaned.push(b)
    }
  }
  cleaned.push(deduped[deduped.length - 1])

  const flat: number[] = []
  for (const p of cleaned) {
    flat.push(p.x, p.y)
  }
  return flat
}

/**
 * Computes smart connector points in world space and returns `{ x, y, points }`
 * where `x, y` is the start point and `points` are relative `[0, 0, ..., dx, dy]`.
 * Supports `'orthogonal'` (smart elbow step path), `'curved'` (smooth S-bezier sampled polyline), and `'straight'`.
 */
export function computeSmartConnectorGeometry(params: {
  startPt: { x: number; y: number }
  endPt: { x: number; y: number }
  startNormal?: { nx: number; ny: number } | null
  endNormal?: { nx: number; ny: number } | null
  startBounds?: BoundingBox | null
  endBounds?: BoundingBox | null
  routeType: ConnectorRouteType
}): { x: number; y: number; points: number[] } {
  const { startPt, endPt, routeType } = params
  const dx = endPt.x - startPt.x
  const dy = endPt.y - startPt.y

  // Infer sensible normals when an endpoint is floating in free space
  const sNorm = params.startNormal ?? (
    Math.abs(dx) >= Math.abs(dy)
      ? { nx: dx >= 0 ? 1 : -1, ny: 0 }
      : { nx: 0, ny: dy >= 0 ? 1 : -1 }
  )

  const eNorm = params.endNormal ?? (
    Math.abs(dx) >= Math.abs(dy)
      ? { nx: dx >= 0 ? -1 : 1, ny: 0 }
      : { nx: 0, ny: dy >= 0 ? -1 : 1 }
  )

  if (routeType === 'straight' || Math.hypot(dx, dy) < 12) {
    return {
      x: startPt.x,
      y: startPt.y,
      points: [0, 0, dx, dy]
    }
  }

  if (routeType === 'curved') {
    const dist = Math.hypot(dx, dy)
    const offset = Math.min(180, Math.max(42, dist * 0.42))
    const c1x = startPt.x + sNorm.nx * offset
    const c1y = startPt.y + sNorm.ny * offset
    const c2x = endPt.x + eNorm.nx * offset
    const c2y = endPt.y + eNorm.ny * offset

    // Sample cubic Bezier so Konva Arrow head aligns cleanly with final tangent and hit-testing works along curve
    const steps = 18
    const relPts: number[] = [0, 0]
    for (let i = 1; i <= steps; i++) {
      const t = i / steps
      const mt = 1 - t
      const bx =
        mt * mt * mt * startPt.x +
        3 * mt * mt * t * c1x +
        3 * mt * t * t * c2x +
        t * t * t * endPt.x
      const by =
        mt * mt * mt * startPt.y +
        3 * mt * mt * t * c1y +
        3 * mt * t * t * c2y +
        t * t * t * endPt.y
      relPts.push(bx - startPt.x, by - startPt.y)
    }
    return {
      x: startPt.x,
      y: startPt.y,
      points: relPts
    }
  }

  // ORTHOGONAL SMART ELBOW ROUTING
  const margin = 24
  const sxOut = startPt.x + sNorm.nx * margin
  const syOut = startPt.y + sNorm.ny * margin
  const exOut = endPt.x + eNorm.nx * margin
  const eyOut = endPt.y + eNorm.ny * margin

  const sHoriz = sNorm.nx !== 0
  const eHoriz = eNorm.nx !== 0

  const worldPts: number[] = [startPt.x, startPt.y]

  if (sHoriz && eHoriz) {
    // Both horizontal ports (e.g. Right -> Left, Right -> Right, Left -> Left)
    const facingForward =
      (sNorm.nx > 0 && eNorm.nx < 0 && endPt.x >= startPt.x + margin * 0.6) ||
      (sNorm.nx < 0 && eNorm.nx > 0 && endPt.x <= startPt.x - margin * 0.6)

    if (facingForward) {
      const midX = (startPt.x + endPt.x) / 2
      worldPts.push(midX, startPt.y, midX, endPt.y)
    } else if (sNorm.nx === eNorm.nx) {
      const outerX =
        sNorm.nx > 0 ? Math.max(sxOut, exOut) : Math.min(sxOut, exOut)
      worldPts.push(outerX, startPt.y, outerX, endPt.y)
    } else {
      // Shapes overlap or reversed horizontally -> route cleanly around top/bottom gap
      let midY = (startPt.y + endPt.y) / 2
      if (params.startBounds && params.endBounds) {
        const topClear = Math.min(params.startBounds.y, params.endBounds.y) - margin
        const botClear =
          Math.max(
            params.startBounds.y + params.startBounds.height,
            params.endBounds.y + params.endBounds.height
          ) + margin
        const gapBetweenY =
          params.endBounds.y > params.startBounds.y + params.startBounds.height
            ? (params.startBounds.y + params.startBounds.height + params.endBounds.y) / 2
            : params.startBounds.y > params.endBounds.y + params.endBounds.height
              ? (params.endBounds.y + params.endBounds.height + params.startBounds.y) / 2
              : null
        midY =
          gapBetweenY ??
          (Math.abs(midY - topClear) < Math.abs(midY - botClear) ? topClear : botClear)
      }
      worldPts.push(sxOut, startPt.y, sxOut, midY, exOut, midY, exOut, endPt.y)
    }
  } else if (!sHoriz && !eHoriz) {
    // Both vertical ports (e.g. Bottom -> Top, Top -> Top, Bottom -> Bottom)
    const facingForward =
      (sNorm.ny > 0 && eNorm.ny < 0 && endPt.y >= startPt.y + margin * 0.6) ||
      (sNorm.ny < 0 && eNorm.ny > 0 && endPt.y <= startPt.y - margin * 0.6)

    if (facingForward) {
      const midY = (startPt.y + endPt.y) / 2
      worldPts.push(startPt.x, midY, endPt.x, midY)
    } else if (sNorm.ny === eNorm.ny) {
      const outerY =
        sNorm.ny > 0 ? Math.max(syOut, eyOut) : Math.min(syOut, eyOut)
      worldPts.push(startPt.x, outerY, endPt.x, outerY)
    } else {
      let midX = (startPt.x + endPt.x) / 2
      if (params.startBounds && params.endBounds) {
        const leftClear = Math.min(params.startBounds.x, params.endBounds.x) - margin
        const rightClear =
          Math.max(
            params.startBounds.x + params.startBounds.width,
            params.endBounds.x + params.endBounds.width
          ) + margin
        const gapBetweenX =
          params.endBounds.x > params.startBounds.x + params.startBounds.width
            ? (params.startBounds.x + params.startBounds.width + params.endBounds.x) / 2
            : params.startBounds.x > params.endBounds.x + params.endBounds.width
              ? (params.endBounds.x + params.endBounds.width + params.startBounds.x) / 2
              : null
        midX =
          gapBetweenX ??
          (Math.abs(midX - leftClear) < Math.abs(midX - rightClear) ? leftClear : rightClear)
      }
      worldPts.push(startPt.x, syOut, midX, syOut, midX, eyOut, endPt.x, eyOut)
    }
  } else if (sHoriz && !eHoriz) {
    // Start horizontal, End vertical -> L-bend if clear, otherwise 3-segment step
    const canSimpleCorner =
      (sNorm.nx > 0 ? endPt.x >= sxOut : endPt.x <= sxOut) &&
      (eNorm.ny > 0 ? startPt.y >= eyOut : startPt.y <= eyOut)
    if (canSimpleCorner) {
      worldPts.push(endPt.x, startPt.y)
    } else {
      worldPts.push(sxOut, startPt.y, sxOut, eyOut, endPt.x, eyOut)
    }
  } else {
    // Start vertical, End horizontal
    const canSimpleCorner =
      (sNorm.ny > 0 ? endPt.y >= syOut : endPt.y <= syOut) &&
      (eNorm.nx > 0 ? startPt.x >= exOut : startPt.x <= exOut)
    if (canSimpleCorner) {
      worldPts.push(startPt.x, endPt.y)
    } else {
      worldPts.push(startPt.x, syOut, exOut, syOut, exOut, endPt.y)
    }
  }

  worldPts.push(endPt.x, endPt.y)

  const relPts: number[] = []
  for (let i = 0; i < worldPts.length; i += 2) {
    relPts.push(worldPts[i] - startPt.x, worldPts[i + 1] - startPt.y)
  }

  return {
    x: startPt.x,
    y: startPt.y,
    points: simplifyOrthogonalPoints(relPts)
  }
}

export function getEdgePointToward(
  el: WhiteboardElement,
  towardX: number,
  towardY: number
): { x: number; y: number } {
  const port = pickAutoAnchorPort(el, towardX, towardY)
  return { x: port.x, y: port.y }
}
