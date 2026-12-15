<script setup lang="ts">
import { CalendarPlus, CircleHelp, KeyRound, LogIn, TreePine, UserPlus } from 'lucide-vue-next'

const year = new Date().getFullYear()

const groups = [
  {
    id: 'footer-explore',
    title: 'Explore',
    links: [
      { to: '/#how-it-works', label: 'How it works', icon: CircleHelp },
      { to: '/register', label: 'Join the exchange', icon: UserPlus },
      { to: '/organizer/register', label: 'Host an exchange', icon: CalendarPlus }
    ]
  },
  {
    id: 'footer-sign-in',
    title: 'Account',
    links: [
      { to: '/login', label: 'Log in', icon: LogIn },
      { to: '/organizer/login', label: 'Organizer portal', icon: KeyRound }
    ]
  }
]
</script>

<template>
  <footer class="footer">
    <div class="footer-garland" aria-hidden="true" />

    <div class="container footer-main">
      <div class="footer-brand">
        <FestiveIllustration name="tree" :size="48" class="footer-art" />
        <div class="footer-brand-text">
          <p class="footer-title">Monita<span class="footer-title-accent">Platform</span></p>
          <p class="footer-tagline">Spreading holiday cheer, one surprise at a time.</p>
          <p class="footer-about">
            A cozy Monito-Monita gift exchange: share your wishlist, let the organizer draw names
            fairly, then unwrap who you are gifting.
          </p>
        </div>
      </div>

      <nav class="footer-nav" aria-label="Footer">
        <div v-for="group in groups" :key="group.id" class="footer-group">
          <h2 :id="group.id" class="footer-heading">{{ group.title }}</h2>
          <ul class="footer-links" :aria-labelledby="group.id">
            <li v-for="link in group.links" :key="link.to">
              <NuxtLink :to="link.to" class="footer-link">
                <component :is="link.icon" :size="16" class="footer-link-icon" />
                <span>{{ link.label }}</span>
              </NuxtLink>
            </li>
          </ul>
        </div>
      </nav>
    </div>

    <div class="container">
      <div class="footer-bottom">
        <p class="footer-meta">&copy; {{ year }} Monita Platform. All rights reserved.</p>
        <ul class="footer-legal" aria-label="Legal">
          <li><NuxtLink to="/privacy">Privacy Policy</NuxtLink></li>
          <li><NuxtLink to="/terms">Terms of Use</NuxtLink></li>
        </ul>
        <p class="footer-meta footer-made">
          Made with
          <TreePine :size="16" class="footer-tree" role="img" aria-label="Christmas cheer" />
          for gift exchanges
        </p>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: auto;
  background: linear-gradient(180deg, var(--white) 0%, var(--pink-50) 100%);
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

/* Brand on the left, link groups on the right. */
.footer-main {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  align-items: start;
  gap: 32px 48px;
  padding-block: 40px 32px;
}

.footer-brand {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  min-width: 0;
}

.footer-art { flex: none; }

.footer-brand-text { min-width: 0; }

.footer-title {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.25rem;
  line-height: 1.3;
  color: var(--ink);
}

.footer-title-accent { color: var(--red-500); margin-left: 4px; }

.footer-tagline {
  margin: 2px 0 10px;
  font-weight: 700;
  color: var(--red-600);
}

.footer-about {
  margin: 0;
  max-width: 44ch;
  color: var(--ink-muted);
  overflow-wrap: anywhere;
}

.footer-nav {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}

.footer-heading {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--red-600);
}

.footer-links {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* Negative inline margin keeps the text aligned with the heading while the
   pill hover background still has breathing room. */
.footer-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 6px 12px;
  margin-inline: -12px;
  border-radius: var(--radius-pill);
  font-weight: 700;
  color: var(--ink);
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.footer-link-icon {
  color: var(--red-500);
  transition: transform 0.15s ease;
}

.footer-link:hover {
  background: var(--pink-100);
  color: var(--red-700);
}

.footer-link:hover .footer-link-icon { transform: translateX(2px); }

.footer-link:focus-visible {
  border-radius: var(--radius-pill);
  color: var(--red-700);
}

.footer-bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 24px;
  padding-block: 18px 24px;
  border-top: 1px solid var(--border);
}

.footer-meta {
  margin: 0;
  font-size: 0.9rem;
  color: var(--ink-muted);
}

.footer-legal {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0 20px;
  font-size: 0.9rem;
}

.footer-legal a { display: inline-block; padding-block: 8px; }

.footer-made {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.footer-tree { color: var(--green-500); }

/* Tablet: brand on its own row above the link groups. */
@media (max-width: 820px) {
  .footer-main { grid-template-columns: minmax(0, 1fr); }
  .footer-about { max-width: 60ch; }
}

/* Phone: everything stacks and the bottom bar reads top to bottom. */
@media (max-width: 480px) {
  .footer-main { padding-block: 32px 24px; gap: 24px; }
  .footer-nav { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .footer-bottom { flex-direction: column; align-items: flex-start; }
}

@media (prefers-reduced-motion: reduce) {
  .footer-link:hover .footer-link-icon { transform: none; }
}
</style>
