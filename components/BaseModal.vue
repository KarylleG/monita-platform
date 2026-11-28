<script setup lang="ts">
import type { PropType } from 'vue'
import { X } from 'lucide-vue-next'

/**
 * Accessible modal dialog.
 * - Teleported to <body>, with aria-modal and a labelled title.
 * - Moves focus inside on open, traps Tab, closes on Escape or backdrop
 *   click (unless `persistent`), and restores focus when it closes.
 */
const open = defineModel('open', { type: Boolean, default: false })

const props = defineProps({
  title: { type: String, required: true },
  size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md', validator: (value: string) => ['sm', 'md', 'lg'].includes(value) },
  persistent: { type: Boolean, default: false }
})

const emit = defineEmits<{ close: [] }>()

const dialogRef = ref<HTMLElement | null>(null)
const titleId = `modal-title-${useId()}`
let previouslyFocused: HTMLElement | null = null

const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusables(): HTMLElement[] {
  return dialogRef.value ? [...dialogRef.value.querySelectorAll<HTMLElement>(FOCUSABLE)] : []
}

function close() {
  if (props.persistent) return
  open.value = false
  emit('close')
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    close()
    return
  }
  if (event.key !== 'Tab') return
  const items = focusables()
  if (items.length === 0) {
    event.preventDefault()
    dialogRef.value?.focus()
    return
  }
  const first = items[0]!
  const last = items[items.length - 1]!
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(open, async (isOpen) => {
  if (import.meta.server) return
  if (isOpen) {
    previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.body.style.overflow = 'hidden'
    await nextTick()
    const target = dialogRef.value?.querySelector<HTMLElement>('[autofocus]') || focusables()[0] || dialogRef.value
    target?.focus()
  } else {
    document.body.style.overflow = ''
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') previouslyFocused.focus()
    previouslyFocused = null
  }
}, { immediate: true })

onBeforeUnmount(() => {
  if (import.meta.client) document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-backdrop" @mousedown.self="close">
        <div
          ref="dialogRef"
          class="modal"
          :class="`modal--${size}`"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
          @keydown="onKeydown"
        >
          <header class="modal-header">
            <h2 :id="titleId" class="modal-title">{{ title }}</h2>
            <button
              v-if="!persistent"
              type="button"
              class="modal-close"
              aria-label="Close dialog"
              @click="close"
            >
              <X :size="20" />
            </button>
          </header>
          <div class="modal-body">
            <slot />
          </div>
          <footer v-if="$slots.footer" class="modal-footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(58, 37, 48, 0.45);
  backdrop-filter: blur(3px);
}

.modal {
  width: 100%;
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  background: var(--white);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  border-top: 6px solid var(--red-500);
}

.modal:focus-visible { box-shadow: var(--shadow-lg), var(--focus-ring); }

.modal--sm { max-width: 440px; }
.modal--md { max-width: 580px; }
.modal--lg { max-width: 760px; }

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 24px 24px 0;
}

.modal-title { margin: 0; font-size: 1.4rem; }

.modal-close {
  flex: none;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 50%;
  background: var(--pink-50);
  color: var(--ink);
  display: grid;
  place-items: center;
  cursor: pointer;
}

.modal-close:hover { background: var(--pink-100); }
.modal-close:focus-visible { box-shadow: var(--focus-ring); border-radius: 50%; }

.modal-body { padding: 16px 24px 24px; }

.modal-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px 24px;
  border-top: 1px dashed var(--border);
}

.modal-enter-active,
.modal-leave-active { transition: opacity 0.2s ease; }
.modal-enter-active .modal,
.modal-leave-active .modal { transition: transform 0.2s ease; }
.modal-enter-from,
.modal-leave-to { opacity: 0; }
.modal-enter-from .modal,
.modal-leave-to .modal { transform: translateY(12px) scale(0.98); }

@media (max-width: 520px) {
  .modal-footer { flex-direction: column-reverse; }
  .modal-footer :deep(.btn) { width: 100%; }
}
</style>
