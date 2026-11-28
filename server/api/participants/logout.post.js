import { revokeParticipantSession } from '../../services/participant-session-service.js'
import { getBearerToken } from '../../utils/tokens.js'

/**
 * POST /api/participants/logout
 * Ends the participant session sent as `Authorization: Bearer <token>`.
 * Always 204, so it is safe to call twice or with an expired token. Other
 * devices the participant signed in on stay signed in. Their personal
 * access code keeps working for signing in again.
 */
export default defineEventHandler(async (event) => {
  const token = getBearerToken(event)
  if (token) await revokeParticipantSession(token)
  setResponseStatus(event, 204)
  return null
})
