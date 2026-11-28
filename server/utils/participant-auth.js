import { getRouterParam, setResponseHeader } from 'h3'
import { resolveParticipantSession } from '../services/participant-session-service.js'
import { forbidden, unauthorized } from './errors.js'
import { getBearerToken } from './tokens.js'

/**
 * Authenticates the caller as a participant using
 * `Authorization: Bearer <participant session token>`.
 *
 * The session token comes from registration or from signing in with email
 * and personal access code. The memorable personal access code itself is
 * never accepted here, nor are event codes or organizer sessions.
 *
 * @returns the caller's participant record.
 * @throws 401 when the token is missing, malformed, unknown, revoked or expired.
 */
export async function requireParticipant(event) {
  const token = getBearerToken(event)
  const participant = token ? await resolveParticipantSession(token) : null
  if (!participant) {
    setResponseHeader(event, 'WWW-Authenticate', 'Bearer realm="participant"')
    throw unauthorized('A valid participant session is required. Please sign in again.')
  }
  event.context.participant = participant
  event.context.participantToken = token
  return participant
}

/**
 * Authenticates the caller and verifies they own the `:id` route parameter.
 *
 * A mismatch is always 403, whether or not the other participant exists, so
 * the endpoint cannot be used to probe which participant ids are valid.
 */
export async function requireParticipantOwnership(event, paramName = 'id') {
  const participant = await requireParticipant(event)
  const requestedId = getRouterParam(event, paramName)
  if (requestedId !== participant.id) {
    throw forbidden('Participants can only access their own records')
  }
  return participant
}
