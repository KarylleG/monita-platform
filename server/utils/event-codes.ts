import {
  CODE_WORDS,
  generateMemorableCode,
  MEMORABLE_CODE_PATTERN,
  normalizeMemorableCode
} from './memorable-codes.ts'

/**
 * Event access codes (e.g. MERRY-4821): how a signed-in participant finds
 * the gift exchange they want to join. An event code is NOT a credential. It
 * never signs anyone in and never grants access to event management:
 * participants and organizers each sign in to their own accounts with email
 * and password. Failed codes are rate limited (utils/event-code-limits.ts).
 *
 * The format and word list live in utils/memorable-codes.ts.
 */
export const EVENT_CODE_WORDS = CODE_WORDS
export const EVENT_CODE_PATTERN = MEMORABLE_CODE_PATTERN
export const generateEventCode = generateMemorableCode
export const normalizeEventCode = normalizeMemorableCode
