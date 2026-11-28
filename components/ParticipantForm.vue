<script setup lang="ts">
import type { Component, PropType } from 'vue'
import type { FieldErrors } from '~~/shared/types/api'
/**
 * Participant details form used for registration and for editing.
 * Validates on blur and on submit, shows backend field errors passed in via
 * `serverErrors`, and only emits `submit` with a clean payload when valid.
 * The parent performs the request and controls `loading`.
 */
const props = defineProps({
  initialValues: { type: Object as PropType<Partial<ParticipantFormValues>>, default: () => ({}) },
  serverErrors: { type: Object as PropType<FieldErrors>, default: () => ({}) },
  loading: { type: Boolean, default: false },
  submitLabel: { type: String, default: 'Submit' },
  /** Optional Lucide icon component shown before the submit label. */
  submitIcon: { type: [Object, Function] as PropType<Component | null>, default: null },
  loadingLabel: { type: String, default: 'Saving…' },
  idPrefix: { type: String, default: 'participant' },
  /**
   * Which fields to show. Joining or editing an event registration uses only
   * PREFERENCE_FIELDS (wishlist, dislikes, notes): name and email belong to
   * the participant's account.
   */
  fields: { type: Array as PropType<readonly ParticipantField[]>, default: () => PARTICIPANT_FIELDS }
})

const emit = defineEmits<{
  submit: [payload: Partial<ParticipantFormValues>]
  cancel: []
}>()

const values = reactive<ParticipantFormValues>({ ...emptyParticipantForm(), ...props.initialValues })
const errors = reactive<FormErrors<ParticipantField>>({})
const touched = reactive<Partial<Record<ParticipantField, boolean>>>({})
const formRef = ref<HTMLFormElement | null>(null)
const limits = PARTICIPANT_FIELD_LIMITS
const showIdentity = computed(() => props.fields.includes('fullName'))

// Backend errors replace client errors for the fields they mention.
watch(
  () => props.serverErrors,
  (serverErrors) => {
    for (const [field, message] of Object.entries(serverErrors || {})) {
      errors[field as ParticipantField] = message
      touched[field as ParticipantField] = true
    }
    if (Object.keys(serverErrors || {}).length) focusFirstError()
  }
)

function validateField(field: ParticipantField) {
  touched[field] = true
  errors[field] = validateParticipantField(field, values[field])
}

// Re-check a touched field while the user corrects it.
watch(values, () => {
  for (const field of props.fields) {
    if (touched[field]) errors[field] = validateParticipantField(field, values[field])
  }
})

async function focusFirstError() {
  await nextTick()
  const firstInvalid = formRef.value?.querySelector<HTMLElement>('[aria-invalid="true"]')
  firstInvalid?.focus()
}

function onSubmit() {
  if (props.loading) return // Guard against double submission.
  const found = validateParticipantForm(values, props.fields)
  for (const field of props.fields) {
    touched[field] = true
    errors[field] = found[field] || ''
  }
  if (Object.keys(found).length > 0) {
    focusFirstError()
    return
  }
  emit('submit', toParticipantPayload(values, props.fields))
}
</script>

<template>
  <form ref="formRef" class="participant-form" novalidate @submit.prevent="onSubmit">
    <p v-if="showIdentity" class="form-legend muted">
      Fields marked with <span class="req" aria-hidden="true">*</span><span class="sr-only">an asterisk</span> are required.
    </p>

    <div v-if="showIdentity" class="form-row">
      <FormField
        :id="`${idPrefix}-fullName`"
        v-model="values.fullName"
        label="Full name"
        required
        autocomplete="name"
        placeholder="e.g. Maria Santos"
        :maxlength="limits.fullNameMax"
        :error="errors.fullName"
        :disabled="loading"
        @blur="validateField('fullName')"
      />
      <FormField
        :id="`${idPrefix}-email`"
        v-model="values.email"
        label="Email address"
        type="email"
        required
        autocomplete="email"
        placeholder="name@example.com"
        :maxlength="limits.emailMax"
        :error="errors.email"
        :disabled="loading"
        @blur="validateField('email')"
      />
    </div>

    <FormField
      :id="`${idPrefix}-wishlist`"
      v-model="values.wishlist"
      label="Gift preferences / wishlist"
      multiline
      hint="Favourite things, sizes, colours or specific gift ideas."
      placeholder="A cozy scarf, a good mystery novel, dark chocolate…"
      :maxlength="limits.textMax"
      :error="errors.wishlist"
      :disabled="loading"
      @blur="validateField('wishlist')"
    />
    <FormField
      :id="`${idPrefix}-dislikes`"
      v-model="values.dislikes"
      label="Things you don't want to receive"
      multiline
      :rows="3"
      hint="Allergies, things you already have, or anything to avoid."
      placeholder="No scented candles please, allergic to nuts…"
      :maxlength="limits.textMax"
      :error="errors.dislikes"
      :disabled="loading"
      @blur="validateField('dislikes')"
    />
    <FormField
      :id="`${idPrefix}-notes`"
      v-model="values.notes"
      label="Additional notes"
      multiline
      :rows="3"
      hint="Anything else your Monito or Monita should know."
      placeholder="I love anything handmade!"
      :maxlength="limits.textMax"
      :error="errors.notes"
      :disabled="loading"
      @blur="validateField('notes')"
    />

    <div class="form-actions">
      <slot name="secondary-action" />
      <BaseButton type="submit" size="lg" :loading="loading" :loading-label="loadingLabel">
        <component :is="submitIcon" v-if="submitIcon" :size="20" />
        {{ submitLabel }}
      </BaseButton>
    </div>
  </form>
</template>

<style scoped>
.participant-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-legend { margin: 0; font-size: 0.95rem; }
.req { color: var(--red-500); font-weight: 800; }

.form-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.form-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 4px;
}

@media (max-width: 640px) {
  .form-row { grid-template-columns: 1fr; }
  .form-actions { flex-direction: column-reverse; }
  .form-actions :deep(.btn) { width: 100%; }
}
</style>
