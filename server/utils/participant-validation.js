import { stringRule, validate } from './validation.js'

/**
 * Input rules for a participant's EVENT REGISTRATION (what they share in one
 * gift exchange). Account details (name, email, password) are validated by
 * account-validation.js and are not part of a registration request.
 *
 *   eventCode  Event access code (e.g. MERRY-4821)   required when joining only
 *   wishlist   Gift Preferences / Wishlist            optional, up to 1000 chars
 *   dislikes   Things They Don't Want to Receive      optional, up to 1000 chars
 *   notes      Additional Notes                       optional, up to 1000 chars
 *
 * Only these fields can be written; anything else (accountId, eventId, id,
 * email...) is rejected as an unknown field.
 */
export const PARTICIPANT_LIMITS = Object.freeze({
  fullNameMin: 2,
  fullNameMax: 100,
  textMax: 1000
})

const preferenceSchema = {
  wishlist: stringRule({ label: 'Wishlist', max: PARTICIPANT_LIMITS.textMax, multiline: true }),
  dislikes: stringRule({ label: 'Dislikes', max: PARTICIPANT_LIMITS.textMax, multiline: true }),
  notes: stringRule({ label: 'Additional notes', max: PARTICIPANT_LIMITS.textMax, multiline: true })
}

// The event to join. Normalised and looked up by the event service; a
// participant can never move a registration to another event.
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

/** Validates a join-event body. Optional preference fields default to ''. */
export function validateJoinEvent(body) {
  const data = validate(body, { eventCode: eventCodeRule, ...preferenceSchema })
  return { wishlist: '', dislikes: '', notes: '', ...data }
}

/** Validates a registration update; at least one preference field is required. */
export function validateRegistrationUpdate(body) {
  return validate(body, preferenceSchema, { partial: true })
}
