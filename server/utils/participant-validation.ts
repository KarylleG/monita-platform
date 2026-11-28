import type { PreferenceFields } from '../../shared/types/api.ts'
import type { RegistrationChanges } from '../repositories/contracts.ts'
import { stringRule, validate } from './validation.ts'
import type { Rule } from './validation.ts'

/**
 * Input rules for a participant's EVENT REGISTRATION (what they share in one
 * gift exchange). Account details (name, email, password) are validated by
 * account-validation.ts and are not part of a registration request.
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

/** A validated join-event body with optional preferences defaulted to ''. */
export interface JoinEventData extends PreferenceFields {
  eventCode: string
}

const preferenceSchema = {
  wishlist: stringRule({ label: 'Wishlist', max: PARTICIPANT_LIMITS.textMax, multiline: true }),
  dislikes: stringRule({ label: 'Dislikes', max: PARTICIPANT_LIMITS.textMax, multiline: true }),
  notes: stringRule({ label: 'Additional notes', max: PARTICIPANT_LIMITS.textMax, multiline: true })
}

// The event to join. Normalised and looked up by the event service; a
// participant can never move a registration to another event.
const eventCodeRule: Rule<string, true> = {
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
export function validateJoinEvent(body: unknown): JoinEventData {
  const data = validate(body, { eventCode: eventCodeRule, ...preferenceSchema })
  return { wishlist: '', dislikes: '', notes: '', ...data }
}

/** Validates a registration update; at least one preference field is required. */
export function validateRegistrationUpdate(body: unknown): RegistrationChanges {
  return validate(body, preferenceSchema, { partial: true })
}
