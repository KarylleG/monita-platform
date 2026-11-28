<script setup>
import { TreePine } from 'lucide-vue-next'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer">
    <div class="footer-garland" aria-hidden="true" />
    <div class="container footer-inner">
      <div class="footer-brand">
        <FestiveIllustration name="tree" :size="48" />
        <div>
          <p class="footer-title">Monita Platform</p>
          <p class="footer-tagline">Spreading holiday cheer, one surprise at a time.</p>
        </div>
      </div>

      <nav aria-label="Footer">
        <ul class="footer-links">
          <li><NuxtLink to="/#how-it-works">How it works</NuxtLink></li>
          <li><NuxtLink to="/register">Join the exchange</NuxtLink></li>
          <li><NuxtLink to="/login">Participant sign in</NuxtLink></li>
          <li><NuxtLink to="/organizer/login">Organizer sign in</NuxtLink></li>
        </ul>
      </nav>
    </div>
    <p class="container footer-copy">© {{ year }} Monita Platform · Made with <TreePine :size="16" class="footer-tree" role="img" aria-label="Christmas cheer" /> for gift exchanges</p>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: auto;
  background: var(--white);
  border-top: 1px solid var(--border);
}

.footer-garland {
  height: 8px;
  background: repeating-linear-gradient(
    90deg,
    var(--red-500) 0 24px,
    var(--pink-200) 24px 48px,
    var(--green-500) 48px 72px,
    var(--pink-200) 72px 96px
  );
}

.footer-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding-block: 32px 16px;
}

.footer-brand {
  display: flex;
  align-items: center;
  gap: 14px;
}

.footer-title {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.15rem;
}

.footer-tagline { margin: 0; color: var(--ink-muted); }

.footer-links {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
}

.footer-links a {
  color: var(--ink);
  font-weight: 600;
  text-decoration: none;
}

.footer-links a:hover { color: var(--red-600); text-decoration: underline; }

.footer-copy {
  padding-block: 8px 24px;
  margin: 0;
  font-size: 0.9rem;
  color: var(--ink-muted);
}

.footer-tree { color: var(--green-500); }

@media (max-width: 640px) {
  .footer-links { flex-direction: column; }
}
</style>
