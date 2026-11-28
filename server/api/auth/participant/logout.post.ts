import { revokeParticipantSession } from '../../../services/participant-session-service.ts'
import {
  clearParticipantSessionCookie,
  readParticipantSessionCookie
} from '../../../utils/participant-session-cookie.ts'

/**
 * POST /api/auth/participant/logout
 * Ends the current participant session on the server and clears the cookie.
 * Always 204. Does not touch an organizer session the browser may also have.
 */
export default defineEventHandler(async (event): Promise<null> => {
  const token = readParticipantSessionCookie(event)
  if (token) await revokeParticipantSession(token)
  clearParticipantSessionCookie(event)
  setResponseStatus(event, 204)
  return null
})
