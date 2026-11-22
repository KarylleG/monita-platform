import { defineEventHandler, setResponseHeader } from 'h3'
import { getOrganizerApiKey } from './config.js'
import { serviceUnavailable, unauthorized } from './errors.js'
import { getBearerToken, safeEqual } from './tokens.js'

/**
 * Organizer authentication: `Authorization: Bearer <NUXT_ORGANIZER_API_KEY>`.
 *
 * - Fails closed with 503 when no (sufficiently long) key is configured.
 * - Missing and wrong credentials get the same 401 response.
 * - Keys are compared in constant time.
 */
export function requireOrganizer(event) {
  if (event.context.organizer === true) return

  const expected = getOrganizerApiKey()
  if (!expected) {
    throw serviceUnavailable('Organizer access is not configured on this server')
  }

  const provided = getBearerToken(event)
  if (!provided || !safeEqual(provided, expected)) {
    setResponseHeader(event, 'WWW-Authenticate', 'Bearer realm="organizer"')
    throw unauthorized('Valid organizer credentials are required')
  }

  event.context.organizer = true
}

/**
 * Wraps a handler so it always authenticates the organizer first.
 * This is defence in depth on top of server/middleware/organizer-auth.js.
 */
export function defineOrganizerHandler(handler) {
  return defineEventHandler(async (event) => {
    requireOrganizer(event)
    return handler(event)
  })
}
