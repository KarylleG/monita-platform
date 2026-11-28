import { defineEventHandler } from 'h3'
import { resolveSession } from '../services/session-service.js'
import { unauthorized } from './errors.js'
import { clearSessionCookie, readSessionCookie } from './organizer-session-cookie.js'

/**
 * Organizer authentication: a live server-side session, identified by the
 * HttpOnly session cookie issued at sign-in. Bearer tokens (including the
 * retired shared organizer key) are not accepted here.
 *
 * On success the organizer is available as `event.context.organizer` and
 * the session as `event.context.organizerSession`. Missing, unknown,
 * revoked and expired sessions all get the same 401, and a stale cookie is
 * cleared.
 *
 * Authentication only proves who the organizer is. Whether they may touch a
 * particular event is decided by utils/event-access.js.
 */
export async function requireOrganizer(event) {
  if (event.context.organizer) return event.context.organizer

  const token = readSessionCookie(event)
  const current = token ? await resolveSession(token) : null
  if (!current) {
    if (token) clearSessionCookie(event)
    throw unauthorized('Organizer sign-in required')
  }

  event.context.organizer = current.organizer
  event.context.organizerSession = current.session
  return current.organizer
}

/**
 * Wraps a handler so it always authenticates the organizer first.
 * This is defence in depth on top of server/middleware/02.organizer-auth.js.
 */
export function defineOrganizerHandler(handler) {
  return defineEventHandler(async (event) => {
    await requireOrganizer(event)
    return handler(event)
  })
}
