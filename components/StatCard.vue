<script setup lang="ts">
import type { PropType } from 'vue'
/** Dashboard statistic tile: label, prominent value and optional detail. */
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  detail: { type: String, default: '' },
  /** A Lucide icon component, e.g. `Users` from lucide-vue-next. */
  icon: { type: [Object, Function], default: null },
  tone: { type: String as PropType<'pink' | 'red' | 'green' | 'gold'>, default: 'pink', validator: (value: string) => ['pink', 'red', 'green', 'gold'].includes(value) }
})
</script>

<template>
  <div class="stat" :class="`stat--${tone}`">
    <span v-if="icon" class="stat-icon" aria-hidden="true"><component :is="icon" :size="24" /></span>
    <div class="stat-body">
      <p class="stat-label">{{ label }}</p>
      <p class="stat-value">{{ value }}</p>
      <p v-if="detail" class="stat-detail">{{ detail }}</p>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.stat {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 20px;
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  min-width: 0;
}

.stat-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  color: var(--red-500);
}

.stat--pink .stat-icon { background: var(--pink-100); }
.stat--red .stat-icon { background: var(--red-50); }
.stat--green .stat-icon { background: var(--green-50); color: var(--green-700); }
.stat--gold .stat-icon { background: #fdf0cc; color: #8a6116; }

.stat-body { min-width: 0; }

.stat-label {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--ink-muted);
}

.stat-value {
  margin: 2px 0 0;
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 600;
  line-height: 1.15;
  color: var(--ink);
  overflow-wrap: anywhere;
}

.stat-detail {
  margin: 4px 0 0;
  font-size: 0.875rem;
  color: var(--ink-muted);
}
</style>
