import { defineEventHandler } from 'h3'
import type { H3Event } from 'h3'
import type { PublicParticipantAccount } from '../../shared/types/api.ts'
import { resolveParticipantSession } from '../services/participant-session-service.ts'
import { unauthorized } from './errors.ts'
import {
  clearParticipantSessionCookie,
  readParticipantSessionCookie
} from './participant-session-cookie.ts'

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
 * utils/registration-access.ts.
 */
export async function requireParticipantAccount(event: H3Event): Promise<PublicParticipantAccount> {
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

/**
 * Wraps a handler so it always authenticates the participant account first;
 * the handler receives the signed-in account.
 */
export function defineParticipantHandler<T>(
  handler: (event: H3Event, account: PublicParticipantAccount) => T | Promise<T>
) {
  return defineEventHandler(async (event) => {
    const account = await requireParticipantAccount(event)
    return handler(event, account)
  })
}
