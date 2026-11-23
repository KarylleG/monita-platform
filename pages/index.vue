<script setup>
useSeoMeta({
  title: 'Holiday gift exchange made merry',
  ogTitle: 'Monita Platform',
  description: 'Register, share your wishlist and discover your Monito or Monita in a cozy Christmas gift exchange.'
})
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
            <li>🎁 Private wishlists</li>
            <li>🔒 Fair, secret draw</li>
            <li>✨ Festive reveal</li>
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
  padding: 6px 14px;
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  font-weight: 700;
  font-size: 0.95rem;
}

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

@keyframes bob {
  50% { transform: translateY(-8px); }
}

@keyframes swing {
  50% { transform: rotate(8deg); }
}

@keyframes spin-slow {
  to { transform: rotate(360deg); }
}
</style>
