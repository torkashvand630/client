/**
 * Lightweight visual-effects engine (screen-space canvas overlay).
 *
 * Powers:
 *  - Laser pointer: glowing, auto-fading trails (ephemeral - never stored as board objects)
 *  - Eraser: cursor ring, sweep trail, ripple, particles and "dissolve" ghosts of erased objects
 *
 * All positions are stored in WORLD coordinates and projected with the current viewport on draw,
 * so effects stay glued to the board while panning / zooming.
 */

export interface FxViewport {
  x: number
  y: number
  scale: number
}

export interface FxDrawOptions {
  tool: string
  dark: boolean
  localUserId: string
  localColor: string
}

/** How long a laser trail takes to fully vanish (ms). */
export const LASER_LIFETIME = 1000
const LASER_MAX_POINTS = 240
const SWEEP_LIFETIME = 360
const MAX_PARTICLES = 700
const MAX_GHOSTS = 40
const ERASER_RING_RADIUS = 10 // screen px, matches the eraser hit-box (20px square)

interface LaserPoint {
  x: number
  y: number
  t: number
}
interface LaserStroke {
  pts: LaserPoint[]
  open: boolean
}
interface LaserTrail {
  color: string
  strokes: LaserStroke[]
}
interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  t0: number
  life: number
  size: number
  color: string
  square: boolean
  rot: number
  vr: number
}
interface Ghost {
  canvas: HTMLCanvasElement
  x: number
  y: number
  w: number
  h: number
  t0: number
  dur: number
}
interface Ripple {
  x: number
  y: number
  t0: number
  dur: number
  color: string
}
interface SweepSample {
  x: number
  y: number
  t: number
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3)

class FxEngine {
  private laser = new Map<string, LaserTrail>()
  private particles: Particle[] = []
  private ghosts: Ghost[] = []
  private ripples: Ripple[] = []
  private sweep: SweepSample[] = []
  private pointer = { x: 0, y: 0, visible: false }
  private pressed = false
  private wakeCb: (() => void) | null = null

  /** Overlay registers a callback that (re)starts its render loop. */
  onWake(cb: (() => void) | null) {
    this.wakeCb = cb
  }
  wake() {
    this.wakeCb?.()
  }

  // ---------------------------------------------------------------- pointer
  setPointer(x: number, y: number) {
    this.pointer.x = x
    this.pointer.y = y
    this.pointer.visible = true
    this.wake()
  }
  hidePointer() {
    if (!this.pointer.visible) return
    this.pointer.visible = false
    this.pressed = false
    this.wake()
  }
  setPressed(v: boolean) {
    this.pressed = v
    this.wake()
  }

  // ------------------------------------------------------------------ laser
  addLaserPoint(userId: string, color: string, x: number, y: number) {
    let trail = this.laser.get(userId)
    if (!trail) {
      trail = { color, strokes: [] }
      this.laser.set(userId, trail)
    }
    trail.color = color
    let stroke = trail.strokes[trail.strokes.length - 1]
    if (!stroke || !stroke.open) {
      stroke = { pts: [], open: true }
      trail.strokes.push(stroke)
    }
    stroke.pts.push({ x, y, t: now() })
    if (stroke.pts.length > LASER_MAX_POINTS) stroke.pts.shift()
    this.wake()
  }
  endLaserStroke(userId: string) {
    const trail = this.laser.get(userId)
    if (!trail) return
    const stroke = trail.strokes[trail.strokes.length - 1]
    if (stroke) stroke.open = false
    this.wake()
  }
  clearLaser(userId: string) {
    this.laser.delete(userId)
  }
  isLaserOpen(userId: string) {
    const trail = this.laser.get(userId)
    const s = trail?.strokes[trail.strokes.length - 1]
    return Boolean(s?.open)
  }

  // ----------------------------------------------------------------- eraser
  addSweep(x: number, y: number) {
    this.sweep.push({ x, y, t: now() })
    if (this.sweep.length > 80) this.sweep.shift()
    this.wake()
  }

  addRipple(x: number, y: number, color: string) {
    this.ripples.push({ x, y, t0: now(), dur: 420, color })
    this.wake()
  }

  addGhost(canvas: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
    if (this.ghosts.length >= MAX_GHOSTS) this.ghosts.shift()
    this.ghosts.push({ canvas, x, y, w, h, t0: now(), dur: 460 })
    this.wake()
  }

  /** Particle burst scattered inside a world-space rectangle. */
  burstInRect(
    rect: { x: number; y: number; width: number; height: number },
    color: string,
    count: number,
    scale: number
  ) {
    const t0 = now()
    const n = Math.max(4, Math.min(count, MAX_PARTICLES - this.particles.length))
    for (let i = 0; i < n; i++) {
      const px = rect.x + Math.random() * rect.width
      const py = rect.y + Math.random() * rect.height
      const ang = Math.random() * Math.PI * 2
      const speed = (40 + Math.random() * 180) / scale
      this.particles.push({
        x: px,
        y: py,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 60 / scale,
        t0,
        life: 380 + Math.random() * 380,
        size: 1.5 + Math.random() * 3,
        color,
        square: Math.random() > 0.55,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 10
      })
    }
    this.wake()
  }

  // ------------------------------------------------------------------- loop
  /** Drop expired data. Returns true while something is still animating. */
  private step(t: number): boolean {
    for (const [id, trail] of this.laser) {
      for (const s of trail.strokes) {
        // A held stroke keeps its last point so the glowing head stays visible
        const keep = s.open ? 1 : 0
        while (s.pts.length > keep && t - s.pts[0].t > LASER_LIFETIME) s.pts.shift()
        // Safety: a peer that vanished mid-stroke must not leave a stuck dot behind
        if (s.open && s.pts.length && t - s.pts[s.pts.length - 1].t > 5000) s.open = false
      }
      trail.strokes = trail.strokes.filter((s) => s.pts.length > 0)
      if (trail.strokes.length === 0) this.laser.delete(id)
    }
    this.particles = this.particles.filter((p) => t - p.t0 < p.life)
    this.ghosts = this.ghosts.filter((g) => t - g.t0 < g.dur)
    this.ripples = this.ripples.filter((r) => t - r.t0 < r.dur)
    this.sweep = this.sweep.filter((s) => t - s.t < SWEEP_LIFETIME)

    return (
      this.laser.size > 0 ||
      this.particles.length > 0 ||
      this.ghosts.length > 0 ||
      this.ripples.length > 0 ||
      this.sweep.length > 0
    )
  }

  /** Draw one frame. Returns true when another frame is required. */
  draw(
    ctx: CanvasRenderingContext2D,
    vp: FxViewport,
    width: number,
    height: number,
    opts: FxDrawOptions
  ): boolean {
    const t = now()
    const animating = this.step(t)
    ctx.clearRect(0, 0, width, height)

    const sx = (x: number) => x * vp.scale + vp.x
    const sy = (y: number) => y * vp.scale + vp.y

    // 1) dissolving ghosts of erased objects
    for (const g of this.ghosts) {
      const p = clamp01((t - g.t0) / g.dur)
      const e = easeOut(p)
      const grow = 1 + 0.07 * e
      const w = g.w * vp.scale * grow
      const h = g.h * vp.scale * grow
      const cx = sx(g.x) + (g.w * vp.scale) / 2
      const cy = sy(g.y) + (g.h * vp.scale) / 2 - e * 10
      ctx.save()
      ctx.globalAlpha = Math.pow(1 - p, 1.4)
      try {
        ctx.filter = `blur(${(e * 5).toFixed(1)}px) saturate(${(1 + e * 0.8).toFixed(2)})`
      } catch {
        /* filter unsupported */
      }
      ctx.drawImage(g.canvas, cx - w / 2, cy - h / 2, w, h)
      ctx.restore()
    }

    // 2) ripples
    for (const r of this.ripples) {
      const p = clamp01((t - r.t0) / r.dur)
      const e = easeOut(p)
      ctx.save()
      ctx.globalAlpha = (1 - p) * 0.8
      ctx.strokeStyle = r.color
      ctx.lineWidth = 2 * (1 - p) + 0.5
      ctx.beginPath()
      ctx.arc(sx(r.x), sy(r.y), 6 + e * 30, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    // 3) particles
    for (const pt of this.particles) {
      const age = t - pt.t0
      const p = clamp01(age / pt.life)
      const secs = age / 1000
      const wx = pt.x + pt.vx * secs
      const wy = pt.y + pt.vy * secs + 0.5 * (420 / vp.scale) * secs * secs
      ctx.save()
      ctx.globalAlpha = 1 - p
      ctx.fillStyle = pt.color
      const size = pt.size * (1 - p * 0.6)
      if (pt.square) {
        ctx.translate(sx(wx), sy(wy))
        ctx.rotate(pt.rot + pt.vr * secs)
        ctx.fillRect(-size / 2, -size / 2, size, size)
      } else {
        ctx.beginPath()
        ctx.arc(sx(wx), sy(wy), size / 2 + 0.3, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    // 4) eraser sweep trail
    if (this.sweep.length > 1) {
      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      for (let i = 1; i < this.sweep.length; i++) {
        const a = this.sweep[i - 1]
        const b = this.sweep[i]
        const age = clamp01((t - b.t) / SWEEP_LIFETIME)
        ctx.globalAlpha = (1 - age) * 0.3
        ctx.strokeStyle = opts.dark ? '#fda4af' : '#f43f5e'
        ctx.lineWidth = ERASER_RING_RADIUS * 2 * (1 - age * 0.6)
        ctx.beginPath()
        ctx.moveTo(sx(a.x), sy(a.y))
        ctx.lineTo(sx(b.x), sy(b.y))
        ctx.stroke()
      }
      ctx.restore()
    }

    // 5) laser trails (all users)
    for (const [userId, trail] of this.laser) {
      for (const stroke of trail.strokes) {
        this.drawLaserStroke(ctx, stroke, trail.color, t, sx, sy, userId === opts.localUserId)
      }
    }

    // 6) tool cursors
    if (this.pointer.visible) {
      const px = this.pointer.x // screen-space
      const py = this.pointer.y
      if (opts.tool === 'eraser') {
        this.drawEraserRing(ctx, px, py, opts.dark)
      } else if (opts.tool === 'laser' && !this.isLaserOpen(opts.localUserId)) {
        this.drawLaserHover(ctx, px, py, opts.localColor, t)
        return true // keep the soft pulse alive while the laser tool hovers
      }
    }

    return animating
  }

  private drawLaserStroke(
    ctx: CanvasRenderingContext2D,
    stroke: LaserStroke,
    color: string,
    t: number,
    sx: (v: number) => number,
    sy: (v: number) => number,
    _isLocal: boolean
  ) {
    const pts = stroke.pts
    if (pts.length === 0) return

    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    const passes = [
      { w: 2.6, a: 0.32, color, blur: 16 },
      { w: 1.35, a: 0.95, color, blur: 0 },
      { w: 0.5, a: 1, color: '#ffffff', blur: 0 }
    ]
    for (const pass of passes) {
      ctx.shadowColor = pass.color
      ctx.shadowBlur = pass.blur
      ctx.strokeStyle = pass.color
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]
        const b = pts[i]
        const age = clamp01((t - b.t) / LASER_LIFETIME)
        ctx.globalAlpha = pass.a * Math.pow(1 - age, 1.5)
        ctx.lineWidth = Math.max(0.6, 5 * pass.w * (1 - age * 0.8))
        ctx.beginPath()
        ctx.moveTo(sx(a.x), sy(a.y))
        ctx.lineTo(sx(b.x), sy(b.y))
        ctx.stroke()
      }
    }

    // glowing head while the stroke is held
    if (stroke.open) {
      const head = pts[pts.length - 1]
      const pulse = 1 + Math.sin(t / 110) * 0.12
      const hx = sx(head.x)
      const hy = sy(head.y)
      ctx.shadowColor = color
      ctx.shadowBlur = 22
      ctx.globalAlpha = 1
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(hx, hy, 7 * pulse, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(hx, hy, 3 * pulse, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  private drawLaserHover(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, t: number) {
    const pulse = 1 + Math.sin(t / 220) * 0.15
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = 12
    ctx.globalAlpha = 0.9
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, 4.5 * pulse, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(x, y, 1.8, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  private drawEraserRing(ctx: CanvasRenderingContext2D, x: number, y: number, dark: boolean) {
    const r = this.pressed ? ERASER_RING_RADIUS * 0.88 : ERASER_RING_RADIUS
    const main = dark ? '#fda4af' : '#e11d48'
    ctx.save()
    if (this.pressed) {
      ctx.fillStyle = 'rgba(244,63,94,0.16)'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.lineWidth = 1.6
    ctx.strokeStyle = main
    ctx.setLineDash(this.pressed ? [] : [4, 3])
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = main
    ctx.beginPath()
    ctx.arc(x, y, 1.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

export const fx = new FxEngine()
