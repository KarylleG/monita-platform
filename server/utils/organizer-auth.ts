import { defineEventHandler } from 'h3'
import type { H3Event } from 'h3'
import type { PublicOrganizer } from '../../shared/types/api.ts'
import { resolveSession } from '../services/session-service.ts'
import { unauthorized } from './errors.ts'
import { clearSessionCookie, readSessionCookie } from './organizer-session-cookie.ts'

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
 * particular event is decided by utils/event-access.ts.
 */
export async function requireOrganizer(event: H3Event): Promise<PublicOrganizer> {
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
 * Wraps a handler so it always authenticates the organizer first; the
 * handler receives the signed-in organizer.
 * This is defence in depth on top of server/middleware/02.organizer-auth.ts.
 */
export function defineOrganizerHandler<T>(handler: (event: H3Event, organizer: PublicOrganizer) => T | Promise<T>) {
  return defineEventHandler(async (event) => {
    const organizer = await requireOrganizer(event)
    return handler(event, organizer)
  })
}
