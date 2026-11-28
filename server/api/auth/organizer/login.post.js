import { authenticateOrganizer } from '../../../services/organizer-account-service.js'
import { createSession, revokeSession } from '../../../services/session-service.js'
import {
  clientAddress,
  loginAccountLimiter,
  loginIpLimiter,
  rejectRateLimited
} from '../../../utils/auth-rate-limits.js'
import { getSessionTtlSeconds } from '../../../utils/config.js'
import { invalidCredentials } from '../../../utils/errors.js'
import { readSessionCookie, writeSessionCookie } from '../../../utils/organizer-session-cookie.js'
import { validateOrganizerLogin } from '../../../utils/organizer-validation.js'

const TOO_MANY = 'Too many failed sign-in attempts. Please wait a few minutes and try again.'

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
export default defineEventHandler(async (event) => {
  const { email, password } = validateOrganizerLogin(await readBody(event))
  const address = clientAddress(event)
  const accountKey = `${email}|${address}`

  for (const [limiter, key] of [[loginAccountLimiter, accountKey], [loginIpLimiter, address]]) {
    const status = limiter.check(key)
    if (status.limited) rejectRateLimited(event, status.retryAfterSeconds, TOO_MANY)
  }

  const organizer = await authenticateOrganizer(email, password)
  if (!organizer) {
    loginAccountLimiter.hit(accountKey)
    loginIpLimiter.hit(address)
    throw invalidCredentials()
  }
  loginAccountLimiter.reset(accountKey)

  const previous = readSessionCookie(event)
  if (previous) await revokeSession(previous)

  const { token, session } = await createSession(organizer.id, { ttlSeconds: getSessionTtlSeconds() })
  writeSessionCookie(event, token, session.expiresAt)
  return { organizer, session }
})
