import { resolveSession } from '../../../services/session-service.js'
import { unauthorized } from '../../../utils/errors.js'
import { clearSessionCookie, readSessionCookie } from '../../../utils/organizer-session-cookie.js'

/**
 * GET /api/auth/organizer/session
 * Returns the signed-in organizer and the session expiry, or 401 when there
 * is no live session (missing, unknown, revoked or expired). A stale cookie
 * is cleared on the way so the browser stops sending it.
 */
export default defineEventHandler(async (event) => {
  const token = readSessionCookie(event)
  const current = token ? await resolveSession(token) : null
  if (!current) {
    if (token) clearSessionCookie(event)
    throw unauthorized('No active organizer session')
  }
  return current
})
