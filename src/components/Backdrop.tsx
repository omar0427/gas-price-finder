import { useEffect, useRef } from 'react'

interface Trail {
  x: number
  y: number
  len: number
  speed: number
  width: number
  rgb: string
  alpha: number
}

function hexToRgb(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16)
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
}

// Warm taillights and cool headlights, like a long-exposure shot of a highway at night.
const LIGHTS = ['255,186,102', '255,186,102', '255,112,84', '226,236,255', '226,236,255']
const ANGLE = -0.42 // radians: travelling up and to the right
const DX = Math.cos(ANGLE)
const DY = Math.sin(ANGLE)
const BASE_COUNT = 70

/** Interactive page background: drifting light trails on a canvas, a soft glow that follows
 * the pointer. Lightweight by design: capped pixel ratio, 70
 * trails, paused while the tab is hidden, and fully static when the user prefers reduced
 * motion. Pointer-events are off, so it never blocks the UI, and clicks do nothing. */
export function Backdrop({ accent }: { accent: string }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const accentRef = useRef(accent)

  useEffect(() => {
    accentRef.current = accent
  }, [accent])

  useEffect(() => {
    const canvas = canvasRef.current
    const root = rootRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !root || !ctx) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const rand = (a: number, b: number) => a + Math.random() * (b - a)
    const makeTrail = (initial: boolean, rgb?: string): Trail => ({
      // New trails enter from below / the left edge so they sweep across the screen.
      x: initial ? rand(-w * 0.2, w) : rand(-w * 0.6, w * 0.7),
      y: initial ? rand(0, h * 1.2) : h + rand(20, h * 0.4),
      len: rand(140, 420),
      speed: rand(0.8, 2.6),
      width: rand(1.2, 3),
      rgb: rgb ?? (Math.random() < 0.12 ? hexToRgb(accentRef.current) : LIGHTS[Math.floor(Math.random() * LIGHTS.length)]),
      alpha: rand(0.22, 0.6),
    })
    let trails: Trail[] = Array.from({ length: BASE_COUNT }, () => makeTrail(true))

    const pointer = { x: w * 0.7, y: h * 0.2, active: false }
    let parallaxX = 0
    let parallaxY = 0

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
      // Gentle parallax toward the pointer.
      const targetX = (pointer.x / w - 0.5) * -24
      const targetY = (pointer.y / h - 0.5) * -16
      parallaxX += (targetX - parallaxX) * 0.05
      parallaxY += (targetY - parallaxY) * 0.05

      for (const t of trails) {
        const hx = t.x + parallaxX
        const hy = t.y + parallaxY
        const tx = hx - DX * t.len
        const ty = hy - DY * t.len
        // Trails near the pointer brighten, like light catching a lens.
        const dist = Math.hypot(hx - pointer.x, hy - pointer.y)
        const boost = pointer.active ? Math.max(0, 1 - dist / 220) : 0
        const alpha = Math.min(0.9, t.alpha + boost * 0.5)
        const grad = ctx.createLinearGradient(tx, ty, hx, hy)
        grad.addColorStop(0, `rgba(${t.rgb},0)`)
        grad.addColorStop(1, `rgba(${t.rgb},${alpha})`)
        ctx.strokeStyle = grad
        ctx.lineWidth = t.width + boost * 1.2
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(hx, hy)
        ctx.stroke()
        // Bright head, like the lamp itself.
        ctx.fillStyle = `rgba(${t.rgb},${Math.min(1, alpha * 1.4)})`
        ctx.beginPath()
        ctx.arc(hx, hy, t.width * 0.9 + boost, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'
    }

    let raf = 0
    const step = () => {
      for (const t of trails) {
        t.x += DX * t.speed
        t.y += DY * t.speed
      }
      // Trails that have left the screen respawn at the bottom/left edge.
      trails = trails.map((t) => (t.x - DX * t.len > w + 40 || t.y - DY * t.len < -40 ? makeTrail(false) : t))
      draw()
      raf = requestAnimationFrame(step)
    }

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.active = true
      root.style.setProperty('--mx', `${e.clientX}px`)
      root.style.setProperty('--my', `${e.clientY}px`)
    }
    const onLeave = () => {
      pointer.active = false
    }
    const onVisibility = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden && !reduceMotion) raf = requestAnimationFrame(step)
    }
    const onResize = () => {
      resize()
      if (reduceMotion) draw()
    }

    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', onVisibility)

    if (reduceMotion) draw()
    else raf = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <div className="backdrop" ref={rootRef} aria-hidden="true" style={{ '--fuel': accent } as React.CSSProperties}>
      <canvas ref={canvasRef} className="backdrop-canvas" />
      <div className="backdrop-spot" />
    </div>
  )
}
