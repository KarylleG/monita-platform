<script setup>
/**
 * Decorative Christmas scene for the homepage hero.
 *
 * - Illustrations drift a few pixels with the mouse (fine pointers only).
 * - Small stars twinkle around the tree.
 * - The gift floats; clicking it (or pressing Enter/Space) pops a few
 *   sparkles and shows a short festive greeting.
 *
 * Only the gift is interactive; everything else ignores the pointer. With
 * prefers-reduced-motion the scene stays still, the greeting still appears.
 */
const reducedMotion = usePrefersReducedMotion()

const GREETINGS = [
  'Merry Christmas! 🎄',
  'Ho ho ho! 🎅',
  'Happy gifting! 🎁',
  "Season's greetings! ❄️",
  'Joy to your exchange! ✨'
]
const SPARKLE_COLORS = ['var(--gold-300)', 'var(--red-500)', 'var(--pink-400)', 'var(--gold-500)']
const MAX_BURSTS = 3
const GREETING_MS = 2600
const BURST_MS = 900

// Fixed positions so server and client render the same markup.
const stars = [
  { top: '6%', left: '30%', size: 14, delay: '0s' },
  { top: '18%', left: '78%', size: 10, delay: '1.1s' },
  { top: '48%', left: '10%', size: 12, delay: '0.6s' },
  { top: '72%', left: '24%', size: 9, delay: '1.8s' },
  { top: '36%', left: '88%', size: 13, delay: '2.4s' },
  { top: '84%', left: '62%', size: 10, delay: '0.3s' }
]

const rootRef = ref(null)
const giftRef = ref(null)
const greeting = ref('')
const greetingIndex = ref(-1)
const wiggling = ref(false)
const bursts = ref([])

const timers = new Set()
let nextBurstId = 1
let frameId = 0
let pointer = null
let parallaxQuery = null

function later(callback, ms) {
  const handle = setTimeout(() => {
    timers.delete(handle)
    callback()
  }, ms)
  timers.add(handle)
  return handle
}

let greetingTimer = null

function openGift() {
  greetingIndex.value = (greetingIndex.value + 1) % GREETINGS.length
  greeting.value = GREETINGS[greetingIndex.value]
  if (greetingTimer) {
    clearTimeout(greetingTimer)
    timers.delete(greetingTimer)
  }
  greetingTimer = later(() => {
    greeting.value = ''
    greetingTimer = null
  }, GREETING_MS)

  if (reducedMotion.value) return

  // Restart the wiggle even if it is still running: drop the class, force a
  // style recalculation, then add it back.
  wiggling.value = false
  nextTick(() => {
    void giftRef.value?.offsetWidth
    wiggling.value = true
  })

  const id = nextBurstId++
  const pieces = Array.from({ length: 8 }, (_, index) => {
    const angle = (index / 8) * Math.PI * 2 + Math.random() * 0.5
    const distance = 46 + Math.random() * 34
    return {
      id: index,
      x: `${Math.round(Math.cos(angle) * distance)}px`,
      y: `${Math.round(Math.sin(angle) * distance)}px`,
      size: `${6 + Math.round(Math.random() * 6)}px`,
      color: SPARKLE_COLORS[index % SPARKLE_COLORS.length]
    }
  })
  bursts.value = [...bursts.value, { id, pieces }].slice(-MAX_BURSTS)
  later(() => {
    bursts.value = bursts.value.filter((burst) => burst.id !== id)
  }, BURST_MS)
}

// ----- Mouse parallax ------------------------------------------------------

function applyParallax() {
  frameId = 0
  const root = rootRef.value
  if (!root || !pointer) return
  const rect = root.getBoundingClientRect()
  const clamp = (value) => Math.max(-1, Math.min(1, value))
  const x = clamp((pointer.x - (rect.left + rect.width / 2)) / 600)
  const y = clamp((pointer.y - (rect.top + rect.height / 2)) / 600)
  root.style.setProperty('--px', x.toFixed(3))
  root.style.setProperty('--py', y.toFixed(3))
}

function onPointerMove(event) {
  if (event.pointerType !== 'mouse' || reducedMotion.value || !parallaxQuery?.matches) return
  pointer = { x: event.clientX, y: event.clientY }
  if (!frameId) frameId = requestAnimationFrame(applyParallax)
}

function resetParallax() {
  rootRef.value?.style.removeProperty('--px')
  rootRef.value?.style.removeProperty('--py')
}

watch(reducedMotion, (reduced) => {
  if (reduced) {
    resetParallax()
    bursts.value = []
    wiggling.value = false
  }
})

onMounted(() => {
  parallaxQuery = window.matchMedia?.('(hover: hover) and (pointer: fine)') ?? null
  window.addEventListener('pointermove', onPointerMove, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onPointerMove)
  if (frameId) cancelAnimationFrame(frameId)
  for (const handle of timers) clearTimeout(handle)
  timers.clear()
})
</script>

<template>
  <div ref="rootRef" class="hero-scene">
    <div class="hero-blob layer" style="--depth: 4px" aria-hidden="true" />

    <svg
      v-for="(star, index) in stars"
      :key="index"
      class="star layer"
      :style="{ top: star.top, left: star.left, animationDelay: star.delay, '--depth': '20px' }"
      :width="star.size"
      :height="star.size"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" />
    </svg>

    <FestiveIllustration name="tree" :size="220" class="art-tree layer" style="--depth: 8px" />
    <FestiveIllustration name="ornament" :size="80" class="art-ornament layer" style="--depth: 14px" />
    <FestiveIllustration name="snowflake" :size="56" class="art-flake layer" style="--depth: 18px" />

    <div class="gift-wrap layer" style="--depth: 12px">
      <Transition name="greeting">
        <span v-if="greeting" :key="greeting" class="greeting" aria-hidden="true">{{ greeting }}</span>
      </Transition>
      <button
        ref="giftRef"
        type="button"
        class="gift-button"
        :class="{ 'is-wiggling': wiggling }"
        aria-label="Open the gift for a festive surprise"
        @click="openGift"
        @animationend="wiggling = false"
      >
        <FestiveIllustration name="gift" :size="130" class="gift-art" />
      </button>
      <span
        v-for="burst in bursts"
        :key="burst.id"
        class="burst"
        aria-hidden="true"
      >
        <span
          v-for="piece in burst.pieces"
          :key="piece.id"
          class="sparkle"
          :style="{ '--x': piece.x, '--y': piece.y, width: piece.size, height: piece.size, background: piece.color }"
        />
      </span>
    </div>

    <p class="sr-only" aria-live="polite">{{ greeting }}</p>
  </div>
</template>

<style scoped>
.hero-scene {
  --px: 0;
  --py: 0;
  position: relative;
  min-height: 340px;
  display: grid;
  place-items: center;
}

/* Each layer shifts with the mouse by its own depth (individual `translate`
   composes with the `transform` animations below). */
.layer {
  translate: calc(var(--px) * var(--depth, 0px)) calc(var(--py) * var(--depth, 0px));
  transition: translate 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

.hero-blob {
  position: absolute;
  width: 320px;
  height: 320px;
  border-radius: 46% 54% 52% 48%;
  background: var(--white);
  box-shadow: var(--shadow-lg);
}

.art-tree { position: relative; pointer-events: none; }

.art-ornament {
  position: absolute;
  top: 16px;
  left: 14%;
  transform-origin: top center;
  animation: swing 5s ease-in-out infinite;
  pointer-events: none;
}

.art-flake {
  position: absolute;
  top: 32px;
  right: 16%;
  animation: spin-slow 14s linear infinite;
  pointer-events: none;
}

.star {
  position: absolute;
  fill: var(--gold-500);
  opacity: 0.35;
  pointer-events: none;
  animation: twinkle 3.2s ease-in-out infinite;
}

/* ----- Gift -------------------------------------------------------------- */

.gift-wrap {
  position: absolute;
  bottom: 20px;
  right: 12%;
  z-index: 2;
}

.gift-button {
  display: block;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: none;
  cursor: pointer;
  animation: bob 4s ease-in-out infinite;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

.gift-button:focus-visible { box-shadow: var(--focus-ring); border-radius: 50%; }

.gift-art {
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.3s ease;
}

.gift-button:hover .gift-art {
  transform: translateY(-4px) rotate(-4deg) scale(1.05);
  filter: drop-shadow(0 10px 14px rgba(168, 54, 86, 0.18));
}

.gift-button:active .gift-art { transform: scale(0.95); transition-duration: 0.08s; }

.gift-button.is-wiggling { animation: wiggle 0.6s ease-in-out; }

.greeting {
  position: absolute;
  bottom: calc(100% + 6px);
  right: 0;
  padding: 8px 14px;
  border-radius: var(--radius-pill);
  background: var(--red-500);
  color: var(--white);
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.95rem;
  line-height: 1.2;
  white-space: nowrap;
  box-shadow: var(--shadow-md);
  pointer-events: none;
}

/* Little speech-bubble tail pointing at the gift. */
.greeting::after {
  content: '';
  position: absolute;
  top: 100%;
  right: 40px;
  border: 7px solid transparent;
  border-top-color: var(--red-500);
}

.greeting-enter-active { transition: opacity 0.25s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
.greeting-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.greeting-enter-from,
.greeting-leave-to { opacity: 0; transform: translateY(6px) scale(0.9); }

.burst {
  position: absolute;
  top: 45%;
  left: 50%;
  width: 0;
  height: 0;
  pointer-events: none;
}

.sparkle {
  position: absolute;
  border-radius: 50%;
  opacity: 0;
  animation: sparkle 0.85s cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
}

.sparkle:nth-child(even) { border-radius: 2px; rotate: 45deg; }

@media (max-width: 860px) {
  .hero-scene { min-height: 260px; }
  .hero-blob { width: 240px; height: 240px; }
  .art-tree { width: 160px; height: 160px; }
  .gift-art { width: 96px; height: 96px; }
  .gift-wrap { right: 18%; }
  .art-ornament { left: 20%; }
}

@media (max-width: 560px) {
  .hero-scene { min-height: 220px; }
  .art-ornament { left: 6%; }
  .gift-wrap { right: 6%; }
}

@keyframes bob {
  50% { transform: translateY(-8px); }
}

@keyframes swing {
  50% { transform: rotate(8deg); }
}

@keyframes spin-slow {
  to { transform: rotate(360deg); }
}

@keyframes twinkle {
  0%, 100% { opacity: 0.25; transform: scale(0.8); }
  50% { opacity: 0.95; transform: scale(1.15); }
}

@keyframes wiggle {
  0%, 100% { transform: rotate(0); }
  20% { transform: rotate(-9deg) scale(1.04); }
  40% { transform: rotate(7deg) scale(1.04); }
  60% { transform: rotate(-4deg); }
  80% { transform: rotate(2deg); }
}

@keyframes sparkle {
  0% { opacity: 1; transform: translate(0, 0) scale(0.4); }
  70% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--x), var(--y)) scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .layer { translate: none; transition: none; }

  .art-ornament,
  .art-flake,
  .star,
  .gift-button,
  .gift-button.is-wiggling { animation: none !important; }

  .star { opacity: 0.6; }
  .gift-art,
  .gift-button:hover .gift-art { transition: none; transform: none; }
  .burst { display: none; }
}
</style>
