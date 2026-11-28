<script setup>
/** Section tabs shared by the organizer pages. */
import { Gift, LayoutDashboard, Users } from 'lucide-vue-next'

const links = [
  { to: '/organizer', label: 'Overview', icon: LayoutDashboard },
  { to: '/organizer/participants', label: 'Participants', icon: Users },
  { to: '/organizer/assignments', label: 'Assignments', icon: Gift }
]
</script>

<template>
  <nav class="org-nav" aria-label="Organizer sections">
    <NuxtLink
      v-for="link in links"
      :key="link.to"
      :to="link.to"
      class="org-link"
      exact-active-class="is-active"
    >
      <component :is="link.icon" :size="18" />
      {{ link.label }}
    </NuxtLink>
  </nav>
</template>

<style scoped>
.org-nav {
  display: flex;
  gap: 6px;
  padding: 6px;
  margin-bottom: 28px;
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  box-shadow: var(--shadow-sm);
  width: fit-content;
  max-width: 100%;
  overflow-x: auto;
}

.org-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 18px;
  border-radius: var(--radius-pill);
  font-weight: 700;
  color: var(--ink);
  text-decoration: none;
  white-space: nowrap;
}

.org-link:hover { background: var(--pink-50); color: var(--ink); }

.org-link.is-active {
  background: var(--red-500);
  color: var(--white);
}

.org-link:focus-visible { border-radius: var(--radius-pill); }

@media (max-width: 520px) {
  .org-nav { width: 100%; gap: 2px; }

  .org-link {
    flex: 1;
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    padding: 8px 6px;
    font-size: 0.85rem;
    border-radius: var(--radius-md);
  }

  .org-nav { border-radius: var(--radius-lg); }
}
</style>
