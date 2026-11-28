<script setup lang="ts">
/**
 * Gently falling snow drawn on a canvas that fills its positioned parent.
 *
 * - Flakes vary in size, opacity, speed, sway and starting position; a few
 *   of the larger ones are slowly turning six-armed crystals.
 * - Flakes that drift off the bottom are recycled at the top with new values.
 * - The number of flakes scales with the area: `maxFlakes` caps it, and
 *   screens narrower than 640px use the lower `smallScreenMax`.
 * - A mouse moving across the page adds a soft breeze in its direction.
 * - Animation stops while the tab is hidden or the canvas is off screen.
 * - With prefers-reduced-motion the snow is drawn once and stays still.
 * - The canvas never receives pointer events, so links, buttons and scrolling
 *   are unaffected. `popAt(x, y)` lets a page pop the flake under a click.
 * - Everything is torn down when the component unmounts.
 */
const props = defineProps({
  /** Upper bound on simultaneous flakes. */
  maxFlakes: { type: Number, default: 70 },
  /** Upper bound on screens narrower than 640px. */
  smallScreenMax: { type: Number, default: 28 },
  /** Flakes per 100,000 px² before the cap is applied. */
  density: { type: Number, default: 6 },
  /** Share of large flakes drawn as crystals (0–1). */
  crystalShare: { type: Number, default: 0.35 }
})

interface Flake {
  x: number
  y: number
  radius: number
  /** Drawn as a six-armed crystal instead of a soft dot. */
  crystal: boolean
  /** Pixels per second. */
  speed: number
  drift: number
  phase: number
  swaySpeed: number
  swayWidth: number
  rotation: number
  spin: number
  opacity: number
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
const reducedMotion = usePrefersReducedMotion()

const CRYSTAL_MIN_RADIUS = 3.6

let context: CanvasRenderingContext2D | null = null
let dotSprite: HTMLCanvasElement | null = null
let crystalSprite: HTMLCanvasElement | null = null
let flakes: Flake[] = []
let width = 0
let height = 0
let frameId = 0
let lastTime = 0
let onScreen = true
let wind = 0
let targetWind = 0
let resizeObserver: ResizeObserver | null = null
let visibilityObserver: IntersectionObserver | null = null

const random = (min: number, max: number): number => min + Math.random() * (max - min)

function createCanvas(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  return canvas
}

/** Soft white dot with a faint pink halo, drawn once and reused for every flake. */
function createDotSprite(): HTMLCanvasElement {
  const size = 32
  const canvas = createCanvas(size)
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
  gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.95)')
  gradient.addColorStop(0.7, 'rgba(247, 143, 171, 0.35)')
  gradient.addColorStop(1, 'rgba(247, 143, 171, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return canvas
}

/** Six-armed snow crystal: white strokes with a soft pink outline. */
function createCrystalSprite(): HTMLCanvasElement {
  const size = 48
  const canvas = createCanvas(size)
  const ctx = canvas.getContext('2d')!
  const centre = size / 2
  const arm = size * 0.4
  ctx.translate(centre, centre)
  ctx.lineCap = 'round'

  const drawArms = () => {
    for (let index = 0; index < 6; index++) {
      ctx.save()
      ctx.rotate((index * Math.PI) / 3)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(0, -arm)
      ctx.moveTo(0, -arm * 0.55)
      ctx.lineTo(-arm * 0.22, -arm * 0.78)
      ctx.moveTo(0, -arm * 0.55)
      ctx.lineTo(arm * 0.22, -arm * 0.78)
      ctx.stroke()
      ctx.restore()
    }
  }

  ctx.strokeStyle = 'rgba(247, 143, 171, 0.45)'
  ctx.lineWidth = 5
  drawArms()
  ctx.strokeStyle = 'rgba(255, 255, 255, 1)'
  ctx.lineWidth = 2.6
  drawArms()
  return canvas
}

function createFlake(anywhere: boolean): Flake {
  // Squaring the random value favours small flakes, with a few larger ones.
  const radius = 1.5 + Math.random() ** 2 * 4
  const crystal = radius >= CRYSTAL_MIN_RADIUS && Math.random() < props.crystalShare
  return {
    x: random(0, width),
    y: anywhere ? random(0, height) : random(-40, -radius * 4),
    radius,
    crystal,
    // Bigger flakes are "closer", so they fall a little faster.
    speed: random(12, 22) + radius * 6,
    drift: random(-8, 8),
    phase: random(0, Math.PI * 2),
    swaySpeed: random(0.4, 1.1),
    swayWidth: random(4, 16),
    rotation: random(0, Math.PI * 2),
    spin: random(-0.6, 0.6),
    opacity: random(0.45, 0.95)
  }
}

function targetCount(): number {
  const cap = window.innerWidth < 640 ? Math.min(props.smallScreenMax, props.maxFlakes) : props.maxFlakes
  return Math.min(cap, Math.round((width * height) / 100000 * props.density))
}

function resize(): void {
  const canvas = canvasRef.value
  if (!canvas || !context) return
  const rect = canvas.getBoundingClientRect()
  width = rect.width
  height = rect.height
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  context.setTransform(ratio, 0, 0, ratio, 0, 0)

  const count = targetCount()
  if (flakes.length > count) flakes.length = count
  while (flakes.length < count) flakes.push(createFlake(true))
  for (const flake of flakes) flake.x = Math.min(flake.x, width)

  if (reducedMotion.value) draw()
}

/** Where a flake is actually drawn this frame (its x includes the sway). */
function drawnX(flake: Flake): number {
  return flake.x + Math.sin(flake.phase) * flake.swayWidth
}

function draw(): void {
  if (!context || !dotSprite || !crystalSprite) return
  context.clearRect(0, 0, width, height)
  for (const flake of flakes) {
    const x = drawnX(flake)
    context.globalAlpha = flake.opacity
    if (flake.crystal) {
      const size = flake.radius * 3.4
      context.save()
      context.translate(x, flake.y)
      context.rotate(flake.rotation)
      context.drawImage(crystalSprite, -size / 2, -size / 2, size, size)
      context.restore()
    } else {
      const size = flake.radius * 2
      context.drawImage(dotSprite, x - flake.radius, flake.y - flake.radius, size, size)
    }
  }
  context.globalAlpha = 1
}

function step(time: number): void {
  // Clamp the time step so a long pause (e.g. a background tab) does not make flakes jump.
  const delta = Math.min((time - (lastTime || time)) / 1000, 0.05)
  lastTime = time
  wind += (targetWind - wind) * Math.min(delta * 1.5, 1)

  for (const flake of flakes) {
    flake.y += flake.speed * delta
    flake.x += (flake.drift + wind * (flake.radius / 3)) * delta
    flake.phase += flake.swaySpeed * delta
    flake.rotation += flake.spin * delta

    if (flake.y - flake.radius * 2 > height) Object.assign(flake, createFlake(false))
    if (flake.x < -20) flake.x = width + 10
    else if (flake.x > width + 20) flake.x = -10
  }

  draw()
  frameId = requestAnimationFrame(step)
}

function start(): void {
  if (frameId || reducedMotion.value || !onScreen || document.hidden || !context) return
  lastTime = 0
  frameId = requestAnimationFrame(step)
}

function stop(): void {
  if (frameId) cancelAnimationFrame(frameId)
  frameId = 0
}

function onVisibilityChange(): void {
  if (document.hidden) stop()
  else start()
}

// A breeze that follows the mouse, at most a few pixels per second.
function onPointerMove(event: PointerEvent): void {
  if (event.pointerType !== 'mouse' || !width) return
  targetWind = (event.clientX / window.innerWidth - 0.5) * 30
}

/**
 * Pops the flake nearest to the viewport point (clientX, clientY), if one is
 * close enough, and sends it back to the top. Returns the flake's viewport
 * position so the caller can show a sparkle there, or null.
 */
function popAt(clientX: number, clientY: number): { x: number, y: number } | null {
  const canvas = canvasRef.value
  if (!canvas || !context || !flakes.length) return null
  const rect = canvas.getBoundingClientRect()
  const x = clientX - rect.left
  const y = clientY - rect.top
  let best: Flake | null = null
  let bestDistance = Infinity
  for (const flake of flakes) {
    const distance = Math.hypot(drawnX(flake) - x, flake.y - y)
    const reach = Math.max(16, flake.radius * 3)
    if (distance <= reach && distance < bestDistance) {
      best = flake
      bestDistance = distance
    }
  }
  if (!best) return null
  const hit = { x: rect.left + drawnX(best), y: rect.top + best.y }
  Object.assign(best, createFlake(false))
  if (!frameId) draw()
  return hit
}

defineExpose({ popAt })

watch(reducedMotion, (reduced) => {
  if (!context) return
  if (reduced) {
    stop()
    draw()
  } else {
    start()
  }
})

onMounted(() => {
  const canvas = canvasRef.value
  context = canvas?.getContext('2d') ?? null
  if (!context) return
  dotSprite = createDotSprite()
  crystalSprite = createCrystalSprite()
  resize()

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas!)

  visibilityObserver = new IntersectionObserver(([entry]) => {
    onScreen = Boolean(entry?.isIntersecting)
    if (onScreen) start()
    else stop()
  })
  visibilityObserver.observe(canvas!)

  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pointermove', onPointerMove, { passive: true })

  if (reducedMotion.value) draw()
  else start()
})

onBeforeUnmount(() => {
  stop()
  resizeObserver?.disconnect()
  visibilityObserver?.disconnect()
  document.removeEventListener('visibilitychange', onVisibilityChange)
  window.removeEventListener('pointermove', onPointerMove)
  flakes = []
  context = null
  dotSprite = null
  crystalSprite = null
})
</script>

<template>
  <canvas ref="canvasRef" class="snow-canvas" aria-hidden="true" />
</template>

<style scoped>
.snow-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
