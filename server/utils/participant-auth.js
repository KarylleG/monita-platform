import { defineEventHandler } from 'h3'
import { resolveParticipantSession } from '../services/participant-session-service.js'
import { unauthorized } from './errors.js'
import {
  clearParticipantSessionCookie,
  readParticipantSessionCookie
} from './participant-session-cookie.js'

/**
 * Participant authentication: a live participant session, identified by the
 * HttpOnly participant session cookie issued at sign-in or registration.
 *
 * Organizer sessions, event codes and bearer tokens are never accepted here.
 * On success the account is available as `event.context.participantAccount`.
 * Missing, unknown, revoked and expired sessions all get the same 401, and a
 * stale cookie is cleared.
 *
 * Which event registrations the account may touch is decided by
 * utils/registration-access.js.
 */
export async function requireParticipantAccount(event) {
  if (event.context.participantAccount) return event.context.participantAccount

  const token = readParticipantSessionCookie(event)
  const current = token ? await resolveParticipantSession(token) : null
  if (!current) {
    if (token) clearParticipantSessionCookie(event)
    throw unauthorized('Participant sign-in required')
  }

  event.context.participantAccount = current.account
  event.context.participantSession = current.session
  return current.account
}

/** Wraps a handler so it always authenticates the participant account first. */
export function defineParticipantHandler(handler) {
  return defineEventHandler(async (event) => {
    await requireParticipantAccount(event)
    return handler(event)
  })
}
