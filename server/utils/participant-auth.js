import { getRouterParam, setResponseHeader } from 'h3'
import { findParticipantByAccessToken } from '../services/participant-service.js'
import { forbidden, unauthorized } from './errors.js'
import { getBearerToken } from './tokens.js'

/**
 * Authenticates the caller as a participant using
 * `Authorization: Bearer <participant access token>`.
 *
 * @returns the caller's participant record.
 * @throws 401 when the token is missing, malformed or unknown.
 */
export async function requireParticipant(event) {
  const token = getBearerToken(event)
  const participant = token ? await findParticipantByAccessToken(token) : null
  if (!participant) {
    setResponseHeader(event, 'WWW-Authenticate', 'Bearer realm="participant"')
    throw unauthorized('A valid participant access token is required')
  }
  event.context.participant = participant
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
