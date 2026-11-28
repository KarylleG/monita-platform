<script setup lang="ts">
/**
 * Decorative Christmas scene for the homepage hero.
 *
 * - Illustrations drift a few pixels with the mouse (fine pointers only).
 * - Small stars twinkle around the tree, whose garland lights glow softly.
 * - The gift floats and bounces; clicking it (or pressing Enter/Space) makes
 *   it wiggle, pops a few sparkles and shows a short festive greeting.
 *
 * Only the gift is interactive; everything else ignores the pointer (the page
 * turns clicks on `data-sparkle` decorations into sparkles). With
 * prefers-reduced-motion the scene stays still, the greeting still appears.
 */
const reducedMotion = usePrefersReducedMotion()
const sparkles = useSparkles()

const GREETINGS = [
  'Merry Christmas! 🎄',
  'Ho ho ho! 🎅',
  'Happy gifting! 🎁',
  "Season's greetings! ❄️",
  'Joy to your exchange! ✨'
]
const GREETING_MS = 2600

// Fixed positions so server and client render the same markup.
const stars = [
  { top: '6%', left: '30%', size: 14, delay: '0s' },
  { top: '18%', left: '78%', size: 10, delay: '1.1s' },
  { top: '48%', left: '10%', size: 12, delay: '0.6s' },
  { top: '72%', left: '24%', size: 9, delay: '1.8s' },
  { top: '36%', left: '88%', size: 13, delay: '2.4s' },
  { top: '84%', left: '62%', size: 10, delay: '0.3s' }
]

const rootRef = ref<HTMLElement | null>(null)
const giftRef = ref<HTMLButtonElement | null>(null)
const greeting = ref('')
const greetingIndex = ref(-1)
const wiggling = ref(false)
let greetingTimer: ReturnType<typeof setTimeout> | undefined

useMouseParallax(rootRef)

function openGift() {
  greetingIndex.value = (greetingIndex.value + 1) % GREETINGS.length
  greeting.value = GREETINGS[greetingIndex.value]
  clearTimeout(greetingTimer)
  greetingTimer = setTimeout(() => { greeting.value = '' }, GREETING_MS)

  if (reducedMotion.value) return

  // Restart the wiggle even if it is still running: drop the class, force a
  // style recalculation, then add it back.
  wiggling.value = false
  nextTick(() => {
    void giftRef.value?.offsetWidth
    wiggling.value = true
  })

  const rect = giftRef.value?.getBoundingClientRect()
  if (rect) sparkles.burst(rect.left + rect.width / 2, rect.top + rect.height * 0.45, { count: 10, spread: 70 })
}

watch(reducedMotion, (reduced) => {
  if (reduced) wiggling.value = false
})

onBeforeUnmount(() => clearTimeout(greetingTimer))
</script>

<template>
  <div ref="rootRef" class="hero-scene">
    <div class="hero-blob layer" style="--depth: 4px" aria-hidden="true" />

    <svg
      v-for="(star, index) in stars"
      :key="index"
      class="star layer"
      data-twinkle
      :style="{ top: star.top, left: star.left, animationDelay: star.delay, '--depth': '20px' }"
      :width="star.size"
      :height="star.size"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" />
    </svg>

    <FestiveIllustration name="tree" :size="220" twinkle class="art-tree layer" style="--depth: 8px" />
    <FestiveIllustration name="ornament" :size="80" class="art-ornament layer" style="--depth: 14px" data-sparkle data-twinkle />
    <FestiveIllustration name="snowflake" :size="56" class="art-flake layer" style="--depth: 18px" data-sparkle data-twinkle />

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
  transform-origin: 50% 90%;
  animation: gift-bounce 4s ease-in-out infinite;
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

/* Float up, then land with a tiny squash-and-settle bounce. */
@keyframes gift-bounce {
  0%, 100% { transform: translateY(0) scale(1, 1); }
  45% { transform: translateY(-10px) scale(1, 1); }
  82% { transform: translateY(0) scale(1.04, 0.96); }
  90% { transform: translateY(-3px) scale(0.99, 1.01); }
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
}
</style>
