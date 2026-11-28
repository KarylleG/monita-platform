<script setup lang="ts">
import type { PropType } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
/**
 * Button or link styled as a button.
 * Pass `to` for internal navigation; otherwise a native <button> is rendered.
 * While `loading` is true the button is disabled and announces it is busy.
 */
const props = defineProps({
  to: { type: [String, Object] as PropType<RouteLocationRaw | null>, default: null },
  type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
  variant: {
    type: String as PropType<'primary' | 'secondary' | 'ghost' | 'danger' | 'success'>,
    default: 'primary',
    validator: (value: string) => ['primary', 'secondary', 'ghost', 'danger', 'success'].includes(value)
  },
  size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md', validator: (value: string) => ['sm', 'md', 'lg'].includes(value) },
  block: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  loadingLabel: { type: String, default: 'Please wait…' }
})

const classes = computed(() => [
  'btn',
  `btn--${props.variant}`,
  `btn--${props.size}`,
  { 'btn--block': props.block, 'btn--loading': props.loading }
])
</script>

<template>
  <NuxtLink v-if="to && !disabled" :to="to" :class="classes">
    <slot />
  </NuxtLink>
  <button
    v-else
    :type="type"
    :class="classes"
    :disabled="disabled || loading"
    :aria-busy="loading ? 'true' : undefined"
  >
    <LoadingSpinner v-if="loading" size="sm" decorative />
    <span v-if="loading">{{ loadingLabel }}</span>
    <slot v-else />
  </button>
</template>

<style scoped>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 2px solid transparent;
  border-radius: var(--radius-pill);
  font-family: var(--font-display);
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
  cursor: pointer;
  transition:
    transform 0.18s var(--ease-out),
    box-shadow 0.18s ease,
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
  white-space: nowrap;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.btn:hover:not(:disabled) { transform: translateY(-2px); }
.btn:active:not(:disabled) {
  transform: translateY(0) scale(0.97);
  transition-duration: 0.06s;
}

/* Touch screens keep :hover after a tap, so skip the lift there. */
@media (hover: none) {
  .btn:hover:not(:disabled) { transform: none; }
  .btn:active:not(:disabled) { transform: scale(0.97); }
}

.btn:focus-visible {
  box-shadow: var(--focus-ring);
  border-radius: var(--radius-pill);
}

.btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.btn--sm { padding: 6px 14px; font-size: 0.9rem; min-height: 36px; }
.btn--md { padding: 10px 22px; font-size: 1rem; min-height: 44px; }
.btn--lg { padding: 14px 30px; font-size: 1.125rem; min-height: 52px; }
.btn--block { width: 100%; }

.btn--primary {
  background: var(--red-500);
  color: var(--white);
  box-shadow: 0 6px 16px rgba(200, 32, 58, 0.28);
}
.btn--primary:hover:not(:disabled) {
  background: var(--red-600);
  color: var(--white);
  box-shadow: 0 10px 22px rgba(200, 32, 58, 0.3);
}
.btn--primary:active:not(:disabled) { box-shadow: 0 4px 10px rgba(200, 32, 58, 0.26); }

.btn--secondary {
  background: var(--white);
  color: var(--red-600);
  border-color: var(--pink-300);
}
.btn--secondary:hover:not(:disabled) { background: var(--pink-50); color: var(--red-700); border-color: var(--pink-400); }

.btn--ghost {
  background: transparent;
  color: var(--ink);
}
.btn--ghost:hover:not(:disabled) { background: var(--pink-100); color: var(--ink); }

.btn--danger {
  background: var(--white);
  color: var(--red-700);
  border-color: var(--red-500);
}
.btn--danger:hover:not(:disabled) { background: var(--red-50); color: var(--red-700); }

.btn--success {
  background: var(--green-500);
  color: var(--white);
  box-shadow: 0 6px 16px rgba(63, 138, 90, 0.28);
}
.btn--success:hover:not(:disabled) { background: var(--green-700); color: var(--white); }
</style>
