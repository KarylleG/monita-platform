import type { FieldErrors } from '~~/shared/types/api'

/**
 * Client-side participant form rules.
 *
 * These mirror server/utils/participant-validation.ts so people get instant
 * feedback, but they are only a convenience: the backend re-validates every
 * request and its answer always wins.
 */
export const PARTICIPANT_FIELD_LIMITS = Object.freeze({
  fullNameMin: 2,
  fullNameMax: 100,
  emailMax: 254,
  textMax: 1000
})

export type ParticipantField = 'fullName' | 'email' | 'wishlist' | 'dislikes' | 'notes'
export type PreferenceField = Extract<ParticipantField, 'wishlist' | 'dislikes' | 'notes'>

/** Form values, keyed by field. */
export type ParticipantFormValues = Record<ParticipantField, string>

/** Per-field error messages for a form. */
export type FormErrors<F extends string = string> = Partial<Record<F, string>>

export const PARTICIPANT_FIELDS: readonly ParticipantField[] = ['fullName', 'email', 'wishlist', 'dislikes', 'notes']

/** The fields that belong to one event registration (the account holds name and email). */
export const PREFERENCE_FIELDS: readonly PreferenceField[] = ['wishlist', 'dislikes', 'notes']

// Same character rules as the backend: no control characters, and single
// line fields may not contain line breaks or tabs.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/
const EMAIL_PATTERN = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,63}$/i

export function emptyParticipantForm(): ParticipantFormValues {
  return { fullName: '', email: '', wishlist: '', dislikes: '', notes: '' }
}

/** Returns an error message for one field, or '' when it is valid. */
export function validateParticipantField(field: string, rawValue: unknown): string {
  const value = String(rawValue ?? '').trim()
  const { fullNameMin, fullNameMax, emailMax, textMax } = PARTICIPANT_FIELD_LIMITS

  switch (field) {
    case 'fullName':
      if (!value) return 'Please enter your full name.'
      if (CONTROL_CHARS.test(value) || /[\r\n\t]/.test(value)) return 'Full name contains invalid characters.'
      if (value.length < fullNameMin) return `Full name must be at least ${fullNameMin} characters.`
      if (value.length > fullNameMax) return `Full name must be at most ${fullNameMax} characters.`
      return ''
    case 'email':
      if (!value) return 'Please enter your email address.'
      if (value.length > emailMax || !EMAIL_PATTERN.test(value)) return 'Please enter a valid email address, like name@example.com.'
      return ''
    case 'wishlist':
    case 'dislikes':
    case 'notes':
      if (CONTROL_CHARS.test(value)) return 'This field contains invalid characters.'
      if (value.length > textMax) return `Please keep this under ${textMax} characters.`
      return ''
    default:
      return ''
  }
}

/** Validates every field and returns `{ field: message }` for the invalid ones. */
export function validateParticipantForm<F extends ParticipantField>(
  values: Partial<Record<F, unknown>>,
  fields: readonly F[] = PARTICIPANT_FIELDS as readonly F[]
): FormErrors<F> {
  const errors: FormErrors<F> = {}
  for (const field of fields) {
    const message = validateParticipantField(field, values[field])
    if (message) errors[field] = message
  }
  return errors
}

/** Trimmed request body containing only the given fields. */
export function toParticipantPayload<F extends ParticipantField>(
  values: Partial<Record<F, unknown>>,
  fields: readonly F[] = PARTICIPANT_FIELDS as readonly F[]
): Record<F, string> {
  return Object.fromEntries(fields.map((field) => [field, String(values[field] ?? '').trim()])) as Record<F, string>
}

/** A message shown above a form. */
export interface FormAlert {
  title: string
  message: string
  /** Offer a sign-in link (the email already has an account). */
  signIn?: boolean
  /** Id of the registration the account already has for this event. */
  existing?: string | null
}

/**
 * Maps a backend VALIDATION_ERROR `details` object onto form fields.
 * Keys that are not fields of this form are ignored.
 */
export function fieldErrorsFromApi<F extends string = ParticipantField>(
  details: unknown,
  fields: readonly F[] = PARTICIPANT_FIELDS as readonly string[] as readonly F[]
): FormErrors<F> {
  if (!details || typeof details !== 'object') return {}
  return Object.fromEntries(
    Object.entries(details as FieldErrors).filter(([field]) => (fields as readonly string[]).includes(field))
  ) as FormErrors<F>
}
