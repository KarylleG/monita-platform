<script setup lang="ts">
/**
 * Renders toasts from useNotify() in a polite live region.
 * The `festive` tone is a Christmas-themed card (used after signing out).
 */
import { CircleCheck, Info, TriangleAlert, X } from 'lucide-vue-next'

const notify = useNotify()

const ICONS = { success: CircleCheck, info: Info, error: TriangleAlert }

// Keep the countdown paused while the pointer is over a toast OR focus is
// inside it; resume only once both have left.
function onPointerLeave(event: PointerEvent, id: number) {
  if (!(event.currentTarget as HTMLElement).contains(document.activeElement)) notify.resume(id)
}

function onFocusOut(event: FocusEvent, id: number) {
  const toast = event.currentTarget as HTMLElement
  if (toast.contains(event.relatedTarget as Node | null) || toast.matches(':hover')) return
  notify.resume(id)
}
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
        @pointerenter="notify.pause(toast.id)"
        @pointerleave="onPointerLeave($event, toast.id)"
        @focusin="notify.pause(toast.id)"
        @focusout="onFocusOut($event, toast.id)"
      >
        <span v-if="toast.tone === 'festive'" class="toast-badge" aria-hidden="true">
          <FestiveIllustration name="tree" :size="30" />
        </span>
        <span v-else class="toast-icon" aria-hidden="true"><component :is="ICONS[toast.tone]" :size="20" /></span>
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
          <X :size="18" />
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
  bottom: calc(16px + env(safe-area-inset-bottom, 0px));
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

.toast-icon { display: flex; padding-top: 2px; color: var(--red-500); }
.toast--success .toast-icon { color: var(--green-500); }
.toast-body { flex: 1; min-width: 0; }
.toast-title { margin: 0; font-weight: 800; }
.toast-message { margin: 0; color: var(--ink); overflow-wrap: anywhere; }

/* Festive: rounded pastel card with a small Christmas tree badge. */
.toast--festive {
  position: relative;
  align-items: center;
  gap: 14px;
  padding: 16px 12px 16px 16px;
  overflow: hidden;
  border: 1px solid var(--pink-200);
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, var(--white) 0%, var(--pink-50) 100%);
}

/* Thin candy-cane ribbon along the top edge, matching ribbon cards. */
.toast--festive::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 4px;
  background: repeating-linear-gradient(
    -45deg,
    var(--red-500) 0 10px,
    var(--white) 10px 20px,
    var(--green-500) 20px 30px,
    var(--white) 30px 40px
  );
}

.toast-badge {
  flex: none;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: var(--pink-100);
  box-shadow: inset 0 0 0 2px var(--white);
}

.toast--festive .toast-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.08rem;
  line-height: 1.3;
  color: var(--red-700);
}

.toast--festive .toast-message {
  margin-top: 2px;
  font-size: 0.95rem;
  line-height: 1.45;
  color: var(--ink);
}

.toast--festive .toast-close { align-self: flex-start; }

.toast-close {
  flex: none;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--ink-muted);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.toast-close:hover { background: var(--pink-100); color: var(--ink); }
.toast-close:focus-visible { box-shadow: var(--focus-ring); border-radius: 50%; }

.toast-enter-active { transition: opacity 0.3s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1); }
.toast-leave-active { transition: opacity 0.25s ease, transform 0.25s ease; }
.toast-enter-from,
.toast-leave-to { opacity: 0; transform: translateX(24px); }

/* The festive card rises in gently instead of sliding sideways. */
.toast--festive.toast-enter-from { transform: translateY(16px) scale(0.96); }

@media (max-width: 480px) {
  .toast-region { left: 16px; right: 16px; width: auto; }
  .toast-enter-from,
  .toast-leave-to,
  .toast--festive.toast-enter-from { transform: translateY(16px); }
}
</style>
