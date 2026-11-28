<script setup lang="ts">
/**
 * Labelled text input or textarea with required indicator, hint, character
 * counter and an accessible error message (linked via aria-describedby).
 */
const model = defineModel({ type: String, default: '' })

const props = defineProps({
  label: { type: String, required: true },
  id: { type: String, default: '' },
  type: { type: String, default: 'text' },
  multiline: { type: Boolean, default: false },
  rows: { type: Number, default: 4 },
  required: { type: Boolean, default: false },
  placeholder: { type: String, default: '' },
  hint: { type: String, default: '' },
  error: { type: String, default: '' },
  maxlength: { type: Number, default: null },
  autocomplete: { type: String, default: 'off' },
  disabled: { type: Boolean, default: false }
})

defineEmits(['blur'])

const generatedId = useId()
const inputId = computed(() => props.id || `field-${generatedId}`)
const hintId = computed(() => `${inputId.value}-hint`)
const errorId = computed(() => `${inputId.value}-error`)
const describedBy = computed(() =>
  [props.hint || props.maxlength ? hintId.value : null, props.error ? errorId.value : null]
    .filter(Boolean)
    .join(' ') || undefined
)
const length = computed(() => (model.value ?? '').length)
</script>

<template>
  <div class="field" :class="{ 'field--error': error }">
    <label :for="inputId" class="field-label">
      {{ label }}
      <span v-if="required" class="field-required" aria-hidden="true">*</span>
      <span v-if="required" class="sr-only">(required)</span>
      <span v-else class="field-optional">Optional</span>
    </label>

    <textarea
      v-if="multiline"
      :id="inputId"
      v-model="model"
      class="field-control"
      :rows="rows"
      :placeholder="placeholder"
      :required="required"
      :maxlength="maxlength ?? undefined"
      :disabled="disabled"
      :aria-invalid="error ? 'true' : 'false'"
      :aria-describedby="describedBy"
      @blur="$emit('blur')"
    />
    <input
      v-else
      :id="inputId"
      v-model="model"
      class="field-control"
      :type="type"
      :placeholder="placeholder"
      :required="required"
      :maxlength="maxlength ?? undefined"
      :autocomplete="autocomplete"
      :disabled="disabled"
      :aria-invalid="error ? 'true' : 'false'"
      :aria-describedby="describedBy"
      @blur="$emit('blur')"
    >

    <div v-if="hint || maxlength" :id="hintId" class="field-meta">
      <span>{{ hint }}</span>
      <span v-if="maxlength" class="field-count" :class="{ 'field-count--near': length > maxlength * 0.9 }">
        {{ length }} / {{ maxlength }}
      </span>
    </div>
    <p v-if="error" :id="errorId" class="field-error" role="alert">
      {{ error }}
    </p>
  </div>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-label {
  font-weight: 700;
  color: var(--ink);
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.field-required { color: var(--red-500); }

.field-optional {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--ink-muted);
  background: var(--pink-50);
  padding: 1px 8px;
  border-radius: var(--radius-pill);
}

.field-control {
  width: 100%;
  font: inherit;
  color: var(--ink);
  background: var(--white);
  border: 2px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 12px 14px;
  min-height: 48px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

textarea.field-control {
  resize: vertical;
  min-height: 110px;
}

/* Darker than a typical placeholder so it still meets 4.5:1 contrast on white. */
.field-control::placeholder { color: #7f6873; opacity: 1; }

.field-control:hover:not(:disabled) { border-color: var(--pink-300); }

.field-control:focus-visible {
  outline: none;
  border-color: var(--red-500);
  box-shadow: 0 0 0 4px var(--pink-100);
}

.field-control:disabled {
  background: var(--pink-50);
  cursor: not-allowed;
}

.field--error .field-control { border-color: var(--red-500); }

.field-meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.875rem;
  color: var(--ink-muted);
}

.field-count { margin-left: auto; font-variant-numeric: tabular-nums; }
.field-count--near { color: var(--red-600); font-weight: 700; }

.field-error {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--red-700);
}
</style>
