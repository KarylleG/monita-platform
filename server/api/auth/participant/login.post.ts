import type { ParticipantSessionResponse } from '../../../../shared/types/api.ts'
import { authenticateParticipantAccount } from '../../../services/participant-account-service.ts'
import { createParticipantSession, revokeParticipantSession } from '../../../services/participant-session-service.ts'
import { validateAccountLogin } from '../../../utils/account-validation.ts'
import {
  clientAddress,
  participantLoginAccountLimiter,
  participantLoginIpLimiter,
  rejectRateLimited
} from '../../../utils/auth-rate-limits.ts'
import { invalidCredentials } from '../../../utils/errors.ts'
import {
  readParticipantSessionCookie,
  writeParticipantSessionCookie
} from '../../../utils/participant-session-cookie.ts'

const TOO_MANY = 'Too many failed sign-in attempts. Please wait a few minutes and try again.'

/**
 * POST /api/auth/participant/login   { email, password, remember? }
 * Participant sign-in. `remember: true` ("Keep me signed in") gives a
 * 30-day cookie; otherwise the cookie ends with the browser session.
 *
 * - 401 INVALID_CREDENTIALS, identical for unknown emails and wrong passwords.
 * - 429 after 5 failures per email and address, or 50 per address, in 15 minutes.
 * - Any participant session the browser already had is replaced.
 * Organizer accounts cannot sign in here (they are a separate role).
 */
export default defineEventHandler(async (event): Promise<ParticipantSessionResponse> => {
  const { email, password, remember } = validateAccountLogin(await readBody<unknown>(event), { allowRemember: true })
  const address = clientAddress(event)
  const accountKey = `${email}|${address}`

  for (const [limiter, key] of [[participantLoginAccountLimiter, accountKey], [participantLoginIpLimiter, address]] as const) {
    const status = limiter.check(key)
    if (status.limited) rejectRateLimited(event, status.retryAfterSeconds, TOO_MANY)
  }

  const account = await authenticateParticipantAccount(email, password)
  if (!account) {
    participantLoginAccountLimiter.hit(accountKey)
    participantLoginIpLimiter.hit(address)
    throw invalidCredentials()
  }
  participantLoginAccountLimiter.reset(accountKey)

  const previous = readParticipantSessionCookie(event)
  if (previous) await revokeParticipantSession(previous)

  const { token, session } = await createParticipantSession(account.id, { persistent: remember })
  writeParticipantSessionCookie(event, token, session)
  return { account, session }
})
