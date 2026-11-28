import { randomInt } from 'node:crypto'

/**
 * Memorable WORD-4DIGITS codes, e.g. MERRY-4821, NOEL-2026, GIFT-7319.
 *
 * The same easy-to-read format is used for two DIFFERENT things, which must
 * never be confused (see utils/event-codes.js and
 * services/participant-access-service.js):
 *   - event access codes: which gift exchange a participant wants to join;
 *   - participant personal access codes: part of a participant's sign-in.
 * Organizers never use codes; they sign in with email and password.
 *
 * - The word comes from a fixed list of short, readable, festive words.
 * - The four digits are drawn with crypto.randomInt (0000-9999).
 * - The server always generates codes; nobody can choose or edit one.
 * - Callers check uniqueness against storage before saving.
 *
 * There are CODE_WORDS.length x 10,000 possible codes (620,000), so codes are
 * guessable compared with long random tokens. Every place that accepts one
 * from the public rate limits failures.
 */
export const CODE_WORDS = Object.freeze([
  'ANGEL', 'BELLS', 'BERRY', 'BOW', 'CANDLE', 'CANDY', 'CAROL', 'CEDAR', 'CHEER', 'CHIME',
  'COCOA', 'COOKIE', 'COZY', 'DOVE', 'ELF', 'FEAST', 'FIR', 'FLAKE', 'FROST', 'GIFT',
  'GINGER', 'GLEE', 'GLOW', 'HOLLY', 'HOPE', 'HUGS', 'IGLOO', 'JOLLY', 'JOY', 'MAGIC',
  'MERRY', 'MINT', 'MITTEN', 'MOCHA', 'NOEL', 'NORTH', 'NUTMEG', 'PARCEL', 'PAROL', 'PARTY',
  'PEACE', 'PINE', 'PLUM', 'POLAR', 'RIBBON', 'SANTA', 'SCARF', 'SKATE', 'SLED', 'SLEIGH',
  'SMILE', 'SNOW', 'SPARKLE', 'STAR', 'SWEET', 'TINSEL', 'TOYS', 'TREAT', 'TWINKLE', 'WISH',
  'WRAP', 'WREATH'
])

const WORDS = new Set(CODE_WORDS)
export const MEMORABLE_CODE_PATTERN = /^[A-Z]{3,8}-\d{4}$/
const MAX_INPUT_LENGTH = 32

// In the digit part, letters that look like digits are read as digits.
const DIGIT_LOOKALIKES = { O: '0', I: '1', L: '1' }

/** A fresh random code such as "SNOW-0427". Uniqueness is checked by the caller. */
export function generateMemorableCode() {
  const word = CODE_WORDS[randomInt(CODE_WORDS.length)]
  const digits = String(randomInt(10_000)).padStart(4, '0')
  return `${word}-${digits}`
}

/**
 * Turns what someone typed into the canonical form, or null when it cannot
 * be a code. Accepts any letter case, surrounding or inner spaces, and a
 * hyphen, space, underscore or nothing between the parts:
 *   " merry 4821 " -> "MERRY-4821", "noel_2O26" -> "NOEL-2026"
 * The result still has to be looked up: a well-formed code may not exist.
 */
export function normalizeMemorableCode(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_INPUT_LENGTH) return null
  const compact = raw.toUpperCase().replace(/\s+/g, ' ').trim()
  const match = /^([A-Z]+)[ _-]?([0-9OIL]{4})$/.exec(compact)
  if (!match) return null
  const [, word, rawDigits] = match
  if (!WORDS.has(word)) return null
  const digits = rawDigits.replace(/[OIL]/g, (letter) => DIGIT_LOOKALIKES[letter])
  return `${word}-${digits}`
}
