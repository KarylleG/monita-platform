<script setup lang="ts">
/** Section tabs shared by the pages of one organizer event. */
import { ArrowLeft, Gift, LayoutDashboard, Users } from 'lucide-vue-next'

const props = defineProps({
  eventId: { type: String, required: true }
})

const links = computed(() => [
  { to: organizerEventPath(props.eventId), label: 'Overview', icon: LayoutDashboard },
  { to: organizerEventPath(props.eventId, '/participants'), label: 'Participants', icon: Users },
  { to: organizerEventPath(props.eventId, '/assignments'), label: 'Assignments', icon: Gift }
])
</script>

<template>
  <div class="org-nav-wrap">
    <NuxtLink to="/organizer" class="back-link">
      <ArrowLeft :size="16" />
      All my events
    </NuxtLink>
    <nav class="org-nav" aria-label="Event sections">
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
  </div>
</template>

<style scoped>
.org-nav-wrap { margin-bottom: 28px; }

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  font-weight: 700;
  color: var(--red-600);
  text-decoration: none;
}

.back-link:hover { text-decoration: underline; color: var(--red-700); }

.org-nav {
  display: flex;
  gap: 6px;
  padding: 6px;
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
