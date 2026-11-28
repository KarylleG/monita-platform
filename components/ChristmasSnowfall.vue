<script setup>
/**
 * Gently falling snow drawn on a canvas that fills its positioned parent.
 *
 * - Flakes vary in size, opacity, speed, sway and starting position.
 * - The number of flakes scales with the area and is capped by `maxFlakes`.
 * - A mouse moving across the page adds a soft breeze in its direction.
 * - Animation stops while the tab is hidden or the canvas is off screen.
 * - With prefers-reduced-motion the snow is drawn once and stays still.
 * - The canvas never receives pointer events, so links and buttons beneath
 *   it keep working. Everything is torn down when the component unmounts.
 */
const props = defineProps({
  /** Upper bound on simultaneous flakes. */
  maxFlakes: { type: Number, default: 70 },
  /** Flakes per 100,000 px² before the cap is applied. */
  density: { type: Number, default: 6 }
})

const canvasRef = ref(null)
const reducedMotion = usePrefersReducedMotion()

let context = null
let sprite = null
let flakes = []
let width = 0
let height = 0
let frameId = 0
let lastTime = 0
let onScreen = true
let wind = 0
let targetWind = 0
let resizeObserver = null
let visibilityObserver = null

const random = (min, max) => min + Math.random() * (max - min)

/** Soft white dot with a faint pink halo, drawn once and reused for every flake. */
function createSprite() {
  const size = 32
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
  gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.95)')
  gradient.addColorStop(0.7, 'rgba(247, 143, 171, 0.35)')
  gradient.addColorStop(1, 'rgba(247, 143, 171, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return canvas
}

function createFlake(anywhere) {
  // Squaring the random value favours small flakes, with a few larger ones.
  const radius = 1.5 + Math.random() ** 2 * 4
  return {
    x: random(0, width),
    y: anywhere ? random(0, height) : random(-40, -radius * 2),
    radius,
    // Bigger flakes are "closer", so they fall a little faster.
    speed: random(12, 22) + radius * 6,
    drift: random(-8, 8),
    phase: random(0, Math.PI * 2),
    swaySpeed: random(0.4, 1.1),
    swayWidth: random(4, 16),
    opacity: random(0.45, 0.95)
  }
}

function targetCount() {
  return Math.min(props.maxFlakes, Math.round((width * height) / 100000 * props.density))
}

function resize() {
  const canvas = canvasRef.value
  if (!canvas) return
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

function draw() {
  context.clearRect(0, 0, width, height)
  for (const flake of flakes) {
    const sway = Math.sin(flake.phase) * flake.swayWidth
    const size = flake.radius * 2
    context.globalAlpha = flake.opacity
    context.drawImage(sprite, flake.x + sway - flake.radius, flake.y - flake.radius, size, size)
  }
  context.globalAlpha = 1
}

function step(time) {
  // Clamp the time step so a long pause (e.g. a background tab) does not make flakes jump.
  const delta = Math.min((time - (lastTime || time)) / 1000, 0.05)
  lastTime = time
  wind += (targetWind - wind) * Math.min(delta * 1.5, 1)

  for (const flake of flakes) {
    flake.y += flake.speed * delta
    flake.x += (flake.drift + wind * (flake.radius / 3)) * delta
    flake.phase += flake.swaySpeed * delta

    if (flake.y - flake.radius > height) Object.assign(flake, createFlake(false))
    if (flake.x < -20) flake.x = width + 10
    else if (flake.x > width + 20) flake.x = -10
  }

  draw()
  frameId = requestAnimationFrame(step)
}

function start() {
  if (frameId || reducedMotion.value || !onScreen || document.hidden || !context) return
  lastTime = 0
  frameId = requestAnimationFrame(step)
}

function stop() {
  if (frameId) cancelAnimationFrame(frameId)
  frameId = 0
}

function onVisibilityChange() {
  if (document.hidden) stop()
  else start()
}

// A breeze that follows the mouse, at most a few pixels per second.
function onPointerMove(event) {
  if (event.pointerType !== 'mouse' || !width) return
  targetWind = (event.clientX / window.innerWidth - 0.5) * 30
}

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
  sprite = createSprite()
  resize()

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)

  visibilityObserver = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    if (onScreen) start()
    else stop()
  })
  visibilityObserver.observe(canvas)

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
  sprite = null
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
