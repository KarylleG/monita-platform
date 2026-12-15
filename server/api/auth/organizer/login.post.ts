import type { OrganizerSessionResponse } from '../../../../shared/types/api.ts'
import { authenticateOrganizer } from '../../../services/organizer-account-service.ts'
import { createSession, revokeSession } from '../../../services/session-service.ts'
import { loginAccountLimiter, loginIpLimiter, withLoginLimits } from '../../../utils/auth-rate-limits.ts'
import { getSessionTtlSeconds } from '../../../utils/config.ts'
import { invalidCredentials } from '../../../utils/errors.ts'
import { readSessionCookie, writeSessionCookie } from '../../../utils/organizer-session-cookie.ts'
import { validateOrganizerLogin } from '../../../utils/organizer-validation.ts'

/**
 * POST /api/auth/organizer/login
 * Public. Verifies email + password and starts a new session (200 + cookie).
 *
 * - 401 INVALID_CREDENTIALS, identical for unknown emails and wrong
 *   passwords, so the endpoint cannot be used to discover accounts.
 * - 429 TOO_MANY_REQUESTS with Retry-After after repeated failures.
 * - Any session the browser already had is revoked and replaced, so a
 *   pre-set cookie can never be "upgraded" by signing in (session fixation).
 */
export default defineEventHandler(async (event): Promise<OrganizerSessionResponse> => {
  const { email, password } = validateOrganizerLogin(await readBody<unknown>(event))
  const organizer = await withLoginLimits(
    event,
    { account: loginAccountLimiter, ip: loginIpLimiter },
    email,
    () => authenticateOrganizer(email, password)
  )
  if (!organizer) throw invalidCredentials()

  const previous = readSessionCookie(event)
  if (previous) await revokeSession(previous)

  const { token, session } = await createSession(organizer.id, { ttlSeconds: getSessionTtlSeconds() })
  writeSessionCookie(event, token, session.expiresAt)
  return { organizer, session }
})
