<script setup lang="ts">
import type { PropType } from 'vue'
/** Small pill describing a state, e.g. "Registration open". */
defineProps({
  tone: {
    type: String as PropType<'neutral' | 'success' | 'warning' | 'danger'>,
    default: 'neutral',
    validator: (value: string) => ['neutral', 'success', 'warning', 'danger'].includes(value)
  }
})
</script>

<template>
  <span class="badge" :class="`badge--${tone}`">
    <span class="badge-dot" aria-hidden="true" />
    <slot />
  </span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: var(--radius-pill);
  font-size: 0.875rem;
  font-weight: 700;
  white-space: nowrap;
}

.badge-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
}

.badge--neutral { background: var(--pink-100); color: var(--ink); }
.badge--success { background: var(--green-100); color: var(--green-700); }
.badge--warning { background: #fdf0cc; color: #6d4c00; }
.badge--danger { background: var(--red-50); color: var(--red-700); }
</style>
