<script setup>
import { Gift, Lock, Sparkles } from 'lucide-vue-next'

useSeoMeta({
  title: 'Holiday gift exchange made merry',
  ogTitle: 'Monita Platform',
  description: 'Register, share your wishlist and discover your Monito or Monita in a cozy Christmas gift exchange.'
})

const steps = [
  {
    art: 'stocking',
    title: 'Register & share your wishlist',
    text: 'Open the invite link from your organizer, then add your name, email, gift ideas and anything you would rather not receive. You get a short personal access code, like GIFT-7319.'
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
    text: 'Sign in with your email and personal access code to reveal who you are gifting, along with their wishlist and notes.'
  }
]
</script>

<template>
  <div>
    <section class="hero" aria-labelledby="hero-title">
      <SnowfallBackground />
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
            <BaseButton to="/register" size="lg">Get started</BaseButton>
            <BaseButton to="/login" variant="secondary" size="lg">I already registered</BaseButton>
          </div>
          <ul class="hero-points">
            <li><Gift :size="18" /> Private wishlists</li>
            <li><Lock :size="18" /> Fair, secret draw</li>
            <li><Sparkles :size="18" /> Festive reveal</li>
          </ul>
        </div>

        <div class="hero-art">
          <div class="hero-blob" aria-hidden="true" />
          <FestiveIllustration name="tree" :size="220" class="art-tree" />
          <FestiveIllustration name="gift" :size="130" class="art-gift" />
          <FestiveIllustration name="ornament" :size="80" class="art-ornament" />
          <FestiveIllustration name="snowflake" :size="56" class="art-flake" />
        </div>
      </div>
    </section>

    <section id="how-it-works" class="how container page" aria-labelledby="how-title">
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
              <FestiveIllustration :name="step.art" :size="56" />
            </div>
            <h3>{{ step.title }}</h3>
            <p class="muted">{{ step.text }}</p>
          </BaseCard>
        </li>
      </ol>
    </section>

    <section class="container cta-wrap" aria-labelledby="cta-title">
      <BaseCard padding="lg" ribbon class="cta">
        <FestiveIllustration name="stocking" :size="96" />
        <div class="cta-copy">
          <h2 id="cta-title">Ready to join the fun?</h2>
          <p class="muted">
            Sign up in under a minute and tell your Monito or Monita what would make you smile.
          </p>
        </div>
        <div class="cta-actions">
          <BaseButton to="/register" size="lg">Get started</BaseButton>
          <BaseButton to="/organizer/login" variant="ghost">I'm the organizer</BaseButton>
        </div>
      </BaseCard>
    </section>
  </div>
</template>

<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  padding-block: clamp(48px, 8vw, 96px);
  background: linear-gradient(180deg, var(--pink-100) 0%, var(--pink-50) 60%, transparent 100%);
}

.hero-inner {
  position: relative;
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

.hero-art {
  position: relative;
  min-height: 340px;
  display: grid;
  place-items: center;
}

.hero-blob {
  position: absolute;
  width: 320px;
  height: 320px;
  border-radius: 46% 54% 52% 48%;
  background: var(--white);
  box-shadow: var(--shadow-lg);
}

.art-tree { position: relative; }
.art-gift { position: absolute; bottom: 20px; right: 12%; animation: bob 4s ease-in-out infinite; }
.art-ornament { position: absolute; top: 16px; left: 14%; animation: swing 5s ease-in-out infinite; transform-origin: top center; }
.art-flake { position: absolute; top: 32px; right: 16%; animation: spin-slow 14s linear infinite; }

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

.cta-wrap { padding-bottom: clamp(48px, 8vw, 88px); }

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

  .hero-art { min-height: 260px; order: -1; }
  .hero-blob { width: 240px; height: 240px; }
  .art-tree { width: 160px; height: 160px; }
  .art-gift { width: 96px; height: 96px; right: 18%; }
  .art-ornament { left: 20%; }

  .cta {
    flex-direction: column;
    text-align: center;
  }

  .cta-actions { justify-content: center; }
}

@media (max-width: 560px) {
  .steps { grid-template-columns: 1fr; }
  .hero-actions :deep(.btn) { width: 100%; }
  .hero-art { min-height: 220px; }
  .art-ornament { left: 6%; }
  .art-gift { right: 6%; }
  .cta-actions :deep(.btn) { width: 100%; }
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

@media (prefers-reduced-motion: reduce) {
  .art-gift,
  .art-ornament,
  .art-flake { animation: none !important; }

  .step-card,
  .step-card:hover { transition: none; transform: none; }
}
</style>
