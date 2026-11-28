import { emailRule } from './email.js'
import { stringRule, validate } from './validation.js'

/**
 * Participant input rules. Only these fields can ever be written by clients.
 *
 *   fullName  Full Name                          required, 2-100 chars
 *   email     Email Address                      required, valid format
 *   wishlist  Gift Preferences / Wishlist        optional, up to 1000 chars
 *   dislikes  Things They Don't Want to Receive  optional, up to 1000 chars
 *   notes     Additional Notes                   optional, up to 1000 chars
 *   eventCode Join code of the event             required on registration only
 */
export const PARTICIPANT_LIMITS = Object.freeze({
  fullNameMin: 2,
  fullNameMax: 100,
  textMax: 1000
})

const participantSchema = {
  fullName: stringRule({
    label: 'Full name',
    required: true,
    min: PARTICIPANT_LIMITS.fullNameMin,
    max: PARTICIPANT_LIMITS.fullNameMax
  }),
  email: emailRule({ label: 'Email address' }),
  wishlist: stringRule({ label: 'Wishlist', max: PARTICIPANT_LIMITS.textMax, multiline: true }),
  dislikes: stringRule({ label: 'Dislikes', max: PARTICIPANT_LIMITS.textMax, multiline: true }),
  notes: stringRule({ label: 'Additional notes', max: PARTICIPANT_LIMITS.textMax, multiline: true })
}

/** Validates a registration body. Optional text fields default to ''. */
export function validateParticipantRegistration(body) {
  const data = validate(body, registrationSchema)
  return { wishlist: '', dislikes: '', notes: '', ...data }
}

// The event to join. Only accepted on registration: a participant can never
// move themselves to another event through an update.
const eventCodeRule = {
  required: true,
  validate(raw) {
    if (typeof raw !== 'string') return { error: 'Event code must be a string' }
    const value = raw.trim()
    if (value.length === 0) return { error: 'Event code is required' }
    if (value.length > 32) return { error: 'Event code is not valid' }
    return { value }
  }
}

const registrationSchema = { ...participantSchema, eventCode: eventCodeRule }

/** Validates a partial update body; at least one known field is required. */
export function validateParticipantUpdate(body) {
  return validate(body, participantSchema, { partial: true })
}

// The personal access code typed at sign-in. Its exact format is checked
// (after normalisation) by the access service, so a malformed code gets the
// same "incorrect" answer as a wrong one.
const accessCodeRule = {
  required: true,
  validate(raw) {
    if (typeof raw !== 'string') return { error: 'Personal access code must be a string' }
    if (raw.trim().length === 0) return { error: 'Personal access code is required' }
    if (raw.length > 32) return { error: 'Personal access code is not valid' }
    return { value: raw }
  }
}

const loginSchema = {
  email: emailRule({ label: 'Email address' }),
  accessCode: accessCodeRule
}

/** Validates a participant sign-in body: { email, accessCode }. */
export function validateParticipantLogin(body) {
  return validate(body, loginSchema)
}
