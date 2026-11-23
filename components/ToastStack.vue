<script setup>
/** Renders toasts from useNotify() in a polite live region. */
const notify = useNotify()
const ICONS = { success: '🎁', info: '❄️', error: '⚠️' }
</script>

<template>
  <div class="toast-region" aria-live="polite" aria-relevant="additions">
    <TransitionGroup name="toast" tag="ul" class="toast-list">
      <li
        v-for="toast in notify.toasts.value"
        :key="toast.id"
        class="toast"
        :class="`toast--${toast.tone}`"
        :role="toast.tone === 'error' ? 'alert' : 'status'"
      >
        <span class="toast-icon" aria-hidden="true">{{ ICONS[toast.tone] }}</span>
        <div class="toast-body">
          <p v-if="toast.title" class="toast-title">{{ toast.title }}</p>
          <p class="toast-message">{{ toast.message }}</p>
        </div>
        <button
          type="button"
          class="toast-close"
          aria-label="Dismiss notification"
          @click="notify.dismiss(toast.id)"
        >
          <span aria-hidden="true">×</span>
        </button>
      </li>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-region {
  position: fixed;
  z-index: 60;
  right: 16px;
  bottom: 16px;
  width: min(380px, calc(100vw - 32px));
  pointer-events: none;
}

.toast-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.toast {
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 14px 14px 16px;
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  border-left: 6px solid var(--pink-400);
}

.toast--success { border-left-color: var(--green-500); }
.toast--error { border-left-color: var(--red-500); }

.toast-icon { font-size: 1.25rem; line-height: 1.4; }
.toast-body { flex: 1; min-width: 0; }
.toast-title { margin: 0; font-weight: 800; }
.toast-message { margin: 0; color: var(--ink); overflow-wrap: anywhere; }

.toast-close {
  flex: none;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--ink-muted);
  font-size: 1.25rem;
  cursor: pointer;
}

.toast-close:hover { background: var(--pink-50); color: var(--ink); }
.toast-close:focus-visible { box-shadow: var(--focus-ring); border-radius: 50%; }

.toast-enter-active,
.toast-leave-active { transition: all 0.25s ease; }
.toast-enter-from,
.toast-leave-to { opacity: 0; transform: translateX(24px); }
</style>
