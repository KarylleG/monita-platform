import {
  CODE_WORDS,
  generateMemorableCode,
  MEMORABLE_CODE_PATTERN,
  normalizeMemorableCode
} from './memorable-codes.js'

/**
 * Event access codes (e.g. MERRY-4821): how participants find the gift
 * exchange they want to join. An event code is NOT a credential. It never
 * signs anyone in, it is not a participant's personal access code, and it
 * never grants access to event management (organizers use email and
 * password). Failed codes are rate limited (utils/event-code-limits.js).
 *
 * The format and word list are shared with personal access codes through
 * utils/memorable-codes.js.
 */
export const EVENT_CODE_WORDS = CODE_WORDS
export const EVENT_CODE_PATTERN = MEMORABLE_CODE_PATTERN
export const generateEventCode = generateMemorableCode
export const normalizeEventCode = normalizeMemorableCode
