<script setup lang="ts">
import type { PropType } from 'vue'
/**
 * Candy-cane style spinner. With a `label` it is announced to screen
 * readers as a status; with `decorative` it is hidden from them.
 */
defineProps({
  size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md', validator: (value: string) => ['sm', 'md', 'lg'].includes(value) },
  label: { type: String, default: '' },
  decorative: { type: Boolean, default: false }
})
</script>

<template>
  <span
    class="spinner-wrap"
    :role="decorative ? undefined : 'status'"
    :aria-hidden="decorative ? 'true' : undefined"
  >
    <span class="spinner" :class="`spinner--${size}`" />
    <span v-if="label" class="spinner-label">{{ label }}</span>
    <span v-else-if="!decorative" class="sr-only">Loading</span>
  </span>
</template>

<style scoped>
.spinner-wrap {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  color: var(--ink-muted);
}

.spinner {
  display: inline-block;
  border-radius: 50%;
  border-style: solid;
  border-color: var(--pink-200);
  border-top-color: var(--red-500);
  border-right-color: var(--green-500);
  animation: spin 0.9s linear infinite;
}

.spinner--sm { width: 16px; height: 16px; border-width: 2px; }
.spinner--md { width: 28px; height: 28px; border-width: 3px; }
.spinner--lg { width: 48px; height: 48px; border-width: 4px; }

.spinner-label { font-weight: 600; }

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  /* Keep a slow rotation so progress is still visible. */
  .spinner { animation: spin 2.4s linear infinite !important; animation-iteration-count: infinite !important; }
}
</style>
