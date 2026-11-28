import type { OrganizerSessionResponse } from '../../../../shared/types/api.ts'
import { resolveSession } from '../../../services/session-service.ts'
import { unauthorized } from '../../../utils/errors.ts'
import { clearSessionCookie, readSessionCookie } from '../../../utils/organizer-session-cookie.ts'

/**
 * GET /api/auth/organizer/session
 * Returns the signed-in organizer and the session expiry, or 401 when there
 * is no live session (missing, unknown, revoked or expired). A stale cookie
 * is cleared on the way so the browser stops sending it.
 */
export default defineEventHandler(async (event): Promise<OrganizerSessionResponse> => {
  const token = readSessionCookie(event)
  const current = token ? await resolveSession(token) : null
  if (!current) {
    if (token) clearSessionCookie(event)
    throw unauthorized('No active organizer session')
  }
  return current
})
