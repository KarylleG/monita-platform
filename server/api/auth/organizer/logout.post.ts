import { revokeSession } from '../../../services/session-service.ts'
import { clearSessionCookie, readSessionCookie } from '../../../utils/organizer-session-cookie.ts'

/**
 * POST /api/auth/organizer/logout
 * Ends the current session on the server and clears the cookie. Always 204,
 * so it is safe to call twice or without a session. The old token stops
 * working immediately, even if a copy of the cookie survives somewhere.
 */
export default defineEventHandler(async (event): Promise<null> => {
  const token = readSessionCookie(event)
  if (token) await revokeSession(token)
  clearSessionCookie(event)
  setResponseStatus(event, 204)
  return null
})
