<script setup lang="ts">
import type { PropType } from 'vue'
/**
 * Confirmation dialog for consequential actions (draw, reset, withdraw).
 * Emits `confirm`; the parent performs the action and controls `loading`.
 * While loading, the dialog cannot be dismissed so the action is not
 * accidentally interrupted or submitted twice.
 */
const open = defineModel('open', { type: Boolean, default: false })

defineProps({
  title: { type: String, required: true },
  confirmLabel: { type: String, default: 'Confirm' },
  cancelLabel: { type: String, default: 'Cancel' },
  loadingLabel: { type: String, default: 'Working…' },
  tone: { type: String as PropType<'primary' | 'danger'>, default: 'primary', validator: (value: string) => ['primary', 'danger'].includes(value) },
  loading: { type: Boolean, default: false }
})

const emit = defineEmits<{ confirm: [], cancel: [] }>()

function cancel() {
  open.value = false
  emit('cancel')
}
</script>

<template>
  <BaseModal v-model:open="open" :title="title" size="sm" :persistent="loading" @close="emit('cancel')">
    <div class="confirm-body">
      <slot />
    </div>
    <template #footer>
      <BaseButton variant="ghost" :disabled="loading" autofocus @click="cancel">
        {{ cancelLabel }}
      </BaseButton>
      <BaseButton
        :variant="tone === 'danger' ? 'danger' : 'primary'"
        :loading="loading"
        :loading-label="loadingLabel"
        @click="emit('confirm')"
      >
        {{ confirmLabel }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.confirm-body { color: var(--ink-muted); }
.confirm-body :deep(strong) { color: var(--ink); }
.confirm-body :deep(p:last-child) { margin-bottom: 0; }
</style>
