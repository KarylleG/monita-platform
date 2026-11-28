/**
 * Typed accessors for server runtime configuration (see nuxt.config.js).
 * Values come from NUXT_* environment variables; nothing secret is hardcoded.
 */

export const ABSOLUTE_MIN_PARTICIPANTS = 3
export const MIN_ORGANIZER_KEY_LENGTH = 32

/**
 * Organizer API key from NUXT_ORGANIZER_API_KEY.
 * Returns null when unset or too short to be safe, so callers fail closed.
 */
export function getOrganizerApiKey() {
  const key = String(useRuntimeConfig().organizerApiKey ?? '').trim()
  return key.length >= MIN_ORGANIZER_KEY_LENGTH ? key : null
}

/**
 * Minimum participants required to generate assignments.
 * Misconfigured or too-small values fall back to the safe minimum of 3:
 * with only two people each would trivially know who drew them.
 */
export function getMinParticipants() {
  const configured = Number.parseInt(useRuntimeConfig().minParticipants, 10)
  return Number.isInteger(configured) && configured >= ABSOLUTE_MIN_PARTICIPANTS
    ? configured
    : ABSOLUTE_MIN_PARTICIPANTS
}

export const DEFAULT_SESSION_TTL_MINUTES = 8 * 60
const MIN_SESSION_TTL_MINUTES = 1
const MAX_SESSION_TTL_MINUTES = 7 * 24 * 60

/**
 * Organizer session lifetime in seconds, from
 * NUXT_ORGANIZER_SESSION_TTL_MINUTES (default 8 hours, clamped to 1 minute
 * .. 7 days). Sessions expire absolutely; activity does not extend them.
 */
export function getSessionTtlSeconds() {
  const configured = Number.parseInt(useRuntimeConfig().organizerSessionTtlMinutes, 10)
  const minutes = Number.isInteger(configured)
    ? Math.min(MAX_SESSION_TTL_MINUTES, Math.max(MIN_SESSION_TTL_MINUTES, configured))
    : DEFAULT_SESSION_TTL_MINUTES
  return minutes * 60
}

/**
 * Whether session cookies get the Secure flag. NUXT_SESSION_COOKIE_SECURE
 * may be 'true' or 'false'; when unset it is on in production builds only,
 * because local development runs on plain http://localhost.
 */
export function shouldUseSecureCookies() {
  const configured = String(useRuntimeConfig().sessionCookieSecure ?? '').trim().toLowerCase()
  if (configured === 'true') return true
  if (configured === 'false') return false
  return process.env.NODE_ENV === 'production'
}
