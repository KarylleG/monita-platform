import type { ParticipantSessionResponse } from '../../../../shared/types/api.ts'
import { resolveParticipantSession } from '../../../services/participant-session-service.ts'
import { unauthorized } from '../../../utils/errors.ts'
import {
  clearParticipantSessionCookie,
  readParticipantSessionCookie
} from '../../../utils/participant-session-cookie.ts'

/**
 * GET /api/auth/participant/session
 * Returns the signed-in participant account and session details, or 401
 * when there is no live participant session. A stale cookie is cleared.
 */
export default defineEventHandler(async (event): Promise<ParticipantSessionResponse> => {
  const token = readParticipantSessionCookie(event)
  const current = token ? await resolveParticipantSession(token) : null
  if (!current) {
    if (token) clearParticipantSessionCookie(event)
    throw unauthorized('No active participant session')
  }
  return current
})
