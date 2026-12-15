/**
 * Typed accessors for server runtime configuration (see nuxt.config.ts).
 * Values come from NUXT_* environment variables; nothing secret is hardcoded.
 * Environment overrides arrive as strings, so every value is parsed here.
 */

export const ABSOLUTE_MIN_PARTICIPANTS = 4

/**
 * Parses the configured draw minimum. Misconfigured or too-small values fall
 * back to the safe minimum of 4: with three people the only possible draws
 * are A -> B -> C -> A or the reverse, so everyone can work out who drew them.
 */
export function resolveMinParticipants(value: unknown): number {
  const configured = Number.parseInt(String(value), 10)
  return Number.isInteger(configured) && configured >= ABSOLUTE_MIN_PARTICIPANTS
    ? configured
    : ABSOLUTE_MIN_PARTICIPANTS
}

/** Minimum participants required to generate assignments. */
export function getMinParticipants(): number {
  return resolveMinParticipants(useRuntimeConfig().minParticipants)
}

export const DEFAULT_SESSION_TTL_MINUTES = 8 * 60
const MIN_SESSION_TTL_MINUTES = 1
const MAX_SESSION_TTL_MINUTES = 7 * 24 * 60

/**
 * Organizer session lifetime in seconds, from
 * NUXT_ORGANIZER_SESSION_TTL_MINUTES (default 8 hours, clamped to 1 minute
 * .. 7 days). Sessions expire absolutely; activity does not extend them.
 */
export function getSessionTtlSeconds(): number {
  const configured = Number.parseInt(String(useRuntimeConfig().organizerSessionTtlMinutes), 10)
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
export function shouldUseSecureCookies(): boolean {
  const configured = String(useRuntimeConfig().sessionCookieSecure ?? '').trim().toLowerCase()
  if (configured === 'true') return true
  if (configured === 'false') return false
  return process.env.NODE_ENV === 'production'
}
