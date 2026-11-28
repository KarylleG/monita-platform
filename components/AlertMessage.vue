<script setup lang="ts">
import type { PropType } from 'vue'
/**
 * Inline message box. Errors use role="alert" so they are announced
 * immediately; other tones use role="status".
 */
const props = defineProps({
  tone: {
    type: String as PropType<'info' | 'success' | 'warning' | 'error'>,
    default: 'info',
    validator: (value: string) => ['info', 'success', 'warning', 'error'].includes(value)
  },
  title: { type: String, default: '' }
})

import { Check, Info, TriangleAlert, X } from 'lucide-vue-next'

const ICONS = { info: Info, success: Check, warning: TriangleAlert, error: X }
const icon = computed(() => ICONS[props.tone])
</script>

<template>
  <div class="alert" :class="`alert--${tone}`" :role="tone === 'error' ? 'alert' : 'status'">
    <span class="alert-icon" aria-hidden="true"><component :is="icon" :size="16" :stroke-width="2.5" /></span>
    <div class="alert-body">
      <p v-if="title" class="alert-title">{{ title }}</p>
      <div class="alert-text"><slot /></div>
    </div>
    <div v-if="$slots.action" class="alert-action">
      <slot name="action" />
    </div>
  </div>
</template>

<style scoped>
.alert {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  border: 1px solid;
}

.alert-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  font-weight: 800;
  color: var(--white);
}

.alert-body { flex: 1; min-width: 0; }
.alert-title { margin: 0 0 2px; font-weight: 800; }
.alert-text :deep(p:last-child) { margin-bottom: 0; }
.alert-action { flex: none; align-self: center; }

.alert--info { background: var(--pink-50); border-color: var(--pink-200); }
.alert--info .alert-icon { background: var(--pink-400); color: var(--ink); }

.alert--success { background: var(--green-50); border-color: var(--green-100); }
.alert--success .alert-icon { background: var(--green-500); }

.alert--warning { background: #fff8e6; border-color: var(--gold-300); }
.alert--warning .alert-icon { background: var(--gold-500); color: var(--ink); }

.alert--error { background: var(--red-50); border-color: #f4b6c0; }
.alert--error .alert-icon { background: var(--red-500); }

@media (max-width: 520px) {
  .alert { flex-wrap: wrap; }
  .alert-action { width: 100%; }
}
</style>
