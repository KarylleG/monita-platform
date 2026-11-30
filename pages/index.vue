<script setup lang="ts">
import { ArrowRight, Gift, Lock, Sparkles } from 'lucide-vue-next'

useSeoMeta({
  // No page title: the tab shows the site name, "Monita".
  ogTitle: 'Monita',
  description: 'Register, share your wishlist and discover your Monito or Monita in a cozy Christmas gift exchange.',
  ogDescription: 'Register, share your wishlist and discover your Monito or Monita in a cozy Christmas gift exchange.'
})

const steps: { art: 'stocking' | 'tree' | 'ornament' | 'gift', title: string, text: string }[] = [
  {
    art: 'stocking',
    title: 'Register & share your wishlist',
    text: 'Create your free participant account once, then open the invite link from your organizer (or enter the event code) and add your gift ideas for that exchange.'
  },
  {
    art: 'tree',
    title: 'Wait for everyone to join',
    text: 'Friends, family or teammates sign up too. You can update your wishlist any time before the big day.'
  },
  {
    art: 'ornament',
    title: 'The organizer draws names',
    text: 'One click creates a fair, random draw. Everyone gives exactly one gift and nobody draws themselves.'
  },
  {
    art: 'gift',
    title: 'Unwrap your Monito/Monita',
    text: 'Sign in with your email and password to reveal who you are gifting in each exchange, along with their wishlist and notes.'
  }
]

// ----- Christmas interactions ------------------------------------------------
// Decorations ignore the pointer, so clicks are handled here: a click on or
// near a `data-sparkle` decoration wiggles it and pops sparkles; a click on
// open background pops the nearest snowflake. Clicks on links, buttons and
// form controls are left alone.
const homeRef = ref<HTMLElement | null>(null)
// The snowfall exposes popAt() (see ChristmasSnowfall.vue).
const snowRef = ref<{ popAt: (x: number, y: number) => { x: number, y: number } | null } | null>(null)
const sparkles = useSparkles()
useOccasionalTwinkle(homeRef)

const INTERACTIVE = 'a, button, input, textarea, select, label, summary, [role="button"], [tabindex]:not([tabindex="-1"])'
const DECORATION_REACH_PX = 8

function decorationAt(x: number, y: number): Element | null {
  const decorations = homeRef.value?.querySelectorAll('[data-sparkle]') ?? []
  for (const element of decorations) {
    const rect = element.getBoundingClientRect()
    if (!rect.width) continue
    const pad = DECORATION_REACH_PX
    if (x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad) return element
  }
  return null
}

function onHomeClick(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof Element) || target.closest(INTERACTIVE)) return
  if (window.getSelection?.()?.toString()) return
  const { clientX: x, clientY: y } = event

  const decoration = decorationAt(x, y)
  if (decoration) {
    wiggleElement(decoration)
    sparkles.burst(x, y, { count: 8, spread: 50 })
    return
  }

  // Snow is hidden behind cards and the hero's white backdrop.
  if (target.closest('.card, .hero-blob')) return
  const flake = snowRef.value?.popAt(x, y)
  if (flake) sparkles.burst(flake.x, flake.y, { count: 6, spread: 26, size: 6 })
}
</script>

<template>
  <div ref="homeRef" class="home" @click="onHomeClick">
    <!-- Snow follows the viewport down the whole page, behind every section. -->
    <div class="snow-layer" aria-hidden="true">
      <div class="snow-viewport">
        <ChristmasSnowfall ref="snowRef" />
      </div>
    </div>

    <section class="hero" aria-labelledby="hero-title">
      <div class="container hero-inner">
        <div class="hero-copy">
          <span class="eyebrow">Monito-Monita · Secret Santa</span>
          <h1 id="hero-title">
            Make this Christmas <span class="hero-highlight">merry &amp; surprising</span>
          </h1>
          <p class="hero-lead">
            Monita Platform runs your gift exchange from sign-up to the big reveal. Everyone shares a
            wishlist, the draw is fair and secret, and each person discovers exactly who they are
            gifting this season.
          </p>
          <div class="hero-actions">
            <BaseButton to="/register" size="lg" class="cta-arrow">
              Get started
              <ArrowRight :size="20" aria-hidden="true" />
            </BaseButton>
            <BaseButton to="/login" variant="secondary" size="lg">I already registered</BaseButton>
          </div>
          <ul class="hero-points">
            <li><Gift :size="18" /> Private wishlists</li>
            <li><Lock :size="18" /> Fair, secret draw</li>
            <li><Sparkles :size="18" /> Festive reveal</li>
          </ul>
        </div>

        <HeroScene class="hero-art" />
      </div>
    </section>

    <section id="how-it-works" class="how container page" aria-labelledby="how-title">
      <FloatingDecorations preset="steps" />
      <div class="section-heading">
        <span class="eyebrow">How it works</span>
        <h2 id="how-title">Four cozy steps to the perfect exchange</h2>
        <p class="muted">No spreadsheets, no paper slips in a hat, and nobody accidentally draws themselves.</p>
      </div>

      <ol class="steps">
        <li v-for="(step, index) in steps" :key="step.title" class="step">
          <BaseCard padding="md" as="div" class="step-card">
            <div class="step-top">
              <span class="step-number" aria-hidden="true">{{ index + 1 }}</span>
              <FestiveIllustration
                :name="step.art"
                :size="56"
                class="step-art"
                :style="{ animationDelay: `${index * -1.1}s` }"
                data-sparkle
                data-twinkle
              />
            </div>
            <h3>{{ step.title }}</h3>
            <p class="muted">{{ step.text }}</p>
          </BaseCard>
        </li>
      </ol>
    </section>

    <section class="container cta-wrap" aria-labelledby="cta-title">
      <FloatingDecorations preset="cta" />
      <BaseCard padding="lg" ribbon class="cta">
        <FestiveIllustration name="stocking" :size="96" class="cta-art" data-sparkle data-twinkle />
        <div class="cta-copy">
          <h2 id="cta-title">Ready to join the fun?</h2>
          <p class="muted">
            Sign up in under a minute and tell your Monito or Monita what would make you smile.
          </p>
        </div>
        <div class="cta-actions">
          <BaseButton to="/register" size="lg" class="cta-arrow">
            Get started
            <ArrowRight :size="20" aria-hidden="true" />
          </BaseButton>
          <BaseButton to="/organizer/login" variant="ghost">I'm the organizer</BaseButton>
        </div>
      </BaseCard>
    </section>

    <SparkleLayer />
  </div>
</template>

<style scoped>
/* Stacking: section backgrounds < snow < section content. */
.home {
  position: relative;
  isolation: isolate;
  /* Spinning and drifting decorations near the edges must not widen the page.
     clip (unlike hidden) creates no scroll container, so the sticky snow works. */
  overflow-x: clip;
}

.snow-layer {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}

.snow-viewport {
  position: sticky;
  top: 0;
  height: 100vh;
  overflow: hidden;
}

.hero {
  position: relative;
  overflow: hidden;
  padding-block: clamp(48px, 8vw, 96px);
  background: linear-gradient(180deg, var(--pink-100) 0%, var(--pink-50) 60%, transparent 100%);
}

.hero-inner {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  align-items: center;
  gap: 40px;
}

.hero-highlight { color: var(--red-500); }

.hero-lead {
  font-size: 1.15rem;
  color: var(--ink-muted);
  max-width: 54ch;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.hero-points {
  list-style: none;
  padding: 0;
  margin: 28px 0 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.hero-points li {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  font-weight: 700;
  font-size: 0.95rem;
}

.hero-points .lucide { color: var(--red-500); }

/* Homepage call to action: the arrow nudges forward on hover and focus. */
.cta-arrow .lucide { transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1); }
.cta-arrow:hover .lucide,
.cta-arrow:focus-visible .lucide { transform: translateX(4px); }

.how {
  position: relative;
  z-index: 2;
  padding-top: clamp(24px, 4vw, 48px);
}

.section-heading {
  text-align: center;
  max-width: 640px;
  margin: 0 auto 40px;
}

.steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.step-card {
  height: 100%;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.step-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
}

.step-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.step-number {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--red-500);
  color: var(--white);
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.15rem;
}

.step-card p { margin: 0; }

.cta-wrap {
  position: relative;
  z-index: 2;
  padding-bottom: clamp(48px, 8vw, 88px);
}

/* Step and call-to-action illustrations float gently and perk up on hover. */
.step-art,
.cta-art {
  animation: art-float 4.5s ease-in-out infinite;
  transition: rotate 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), scale 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.step-card:hover .step-art { rotate: -10deg; scale: 1.12; }
.cta:hover .cta-art { rotate: 8deg; scale: 1.06; }

.cta {
  display: flex;
  align-items: center;
  gap: 28px;
  background: linear-gradient(120deg, var(--white) 0%, var(--pink-50) 100%);
}

.cta-copy { flex: 1; }
.cta-copy h2 { margin-bottom: 4px; }
.cta-copy p { margin: 0; }

.cta-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 1024px) {
  .steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 860px) {
  .hero-inner {
    grid-template-columns: 1fr;
    text-align: center;
  }

  .hero-lead { margin-inline: auto; }
  .hero-actions,
  .hero-points { justify-content: center; }

  .hero-art { order: -1; }

  .cta {
    flex-direction: column;
    text-align: center;
  }

  .cta-actions { justify-content: center; }
}

@media (max-width: 560px) {
  .steps { grid-template-columns: 1fr; }
  .hero-actions :deep(.btn) { width: 100%; }
  .cta-actions :deep(.btn) { width: 100%; }
}

@media (prefers-reduced-motion: reduce) {
  .cta-arrow .lucide,
  .cta-arrow:hover .lucide,
  .cta-arrow:focus-visible .lucide { transition: none; transform: none; }

  .step-card,
  .step-card:hover { transition: none; transform: none; }

  .step-art,
  .cta-art { animation: none; transition: none; }
  .step-card:hover .step-art,
  .cta:hover .cta-art { rotate: none; scale: none; }
}

@keyframes art-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}
</style>
