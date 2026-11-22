/**
 * Typed accessors for server runtime configuration (see nuxt.config.js).
 * Values come from NUXT_* environment variables; nothing secret is hardcoded.
 */

export const ABSOLUTE_MIN_PARTICIPANTS = 3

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
