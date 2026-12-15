<script setup lang="ts">
import type { PropType } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

/** Footer of the sign-in and sign-up cards: one question and link per row. */
defineProps({
  links: {
    type: Array as PropType<{ question: string, label: string, to: RouteLocationRaw }[]>,
    required: true
  }
})
</script>

<template>
  <ul class="auth-links">
    <li v-for="link in links" :key="link.question" class="auth-link-row">
      <span class="muted">{{ link.question }}</span>
      <NuxtLink :to="link.to" class="auth-link">{{ link.label }}</NuxtLink>
    </li>
  </ul>
</template>

<style scoped>
.auth-links {
  list-style: none;
  width: 100%;
  margin: 0;
  padding: 0;
}

.auth-link-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0 16px;
}

.auth-link {
  padding-block: 8px;
  font-weight: 700;
  text-align: right;
  text-decoration: none;
}

.auth-link:hover { text-decoration: underline; }

/* Phones: the link sits under its question instead of squeezing beside it. */
@media (max-width: 480px) {
  .auth-link-row { flex-direction: column; align-items: flex-start; }
  .auth-link-row + .auth-link-row { margin-top: 8px; }
  .auth-link { text-align: left; }
}
</style>
