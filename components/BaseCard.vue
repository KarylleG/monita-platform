<script setup lang="ts">
import type { PropType } from 'vue'
/** Rounded white card with an optional festive ribbon accent. */
defineProps({
  as: { type: String, default: 'section' },
  padding: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md', validator: (value: string) => ['sm', 'md', 'lg'].includes(value) },
  ribbon: { type: Boolean, default: false }
})
</script>

<template>
  <component :is="as" class="card" :class="[`card--${padding}`, { 'card--ribbon': ribbon }]">
    <header v-if="$slots.header" class="card-header">
      <slot name="header" />
    </header>
    <slot />
    <footer v-if="$slots.footer" class="card-footer">
      <slot name="footer" />
    </footer>
  </component>
</template>

<style scoped>
.card {
  position: relative;
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  min-width: 0;
}

.card--sm { padding: 16px; }
.card--md { padding: clamp(20px, 3vw, 28px); }
.card--lg { padding: clamp(24px, 5vw, 44px); }

.card--ribbon { overflow: hidden; }
.card--ribbon::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 6px;
  background: repeating-linear-gradient(
    -45deg,
    var(--red-500) 0 12px,
    var(--white) 12px 24px,
    var(--green-500) 24px 36px,
    var(--white) 36px 48px
  );
}

.card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.card-header :deep(h2),
.card-header :deep(h3) { margin: 0; }

.card-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px dashed var(--border);
}
</style>
