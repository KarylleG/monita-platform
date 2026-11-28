import type { OrganizerRegistrationResponse } from '../../../../shared/types/api.ts'
import { STORAGE } from '../../../repositories/index.ts'
import { registerOrganizer } from '../../../services/organizer-account-service.ts'
import { createSession } from '../../../services/session-service.ts'
import { clientAddress, registrationIpLimiter, rejectRateLimited } from '../../../utils/auth-rate-limits.ts'
import { getSessionTtlSeconds } from '../../../utils/config.ts'
import { writeSessionCookie } from '../../../utils/organizer-session-cookie.ts'
import { validateOrganizerRegistration } from '../../../utils/organizer-validation.ts'

/**
 * POST /api/auth/organizer/register
 * Public. Creates an organizer account and signs it in (201 + session
 * cookie). 400 for invalid input, 409 when the email is taken, 429 when
 * this address has created too many accounts recently.
 *
 * `storage.persistent` tells the client honestly whether the account will
 * survive a server restart (it will not while in-memory storage is active).
 */
export default defineEventHandler(async (event): Promise<OrganizerRegistrationResponse> => {
  const address = clientAddress(event)
  const blocked = registrationIpLimiter.check(address)
  if (blocked.limited) {
    rejectRateLimited(event, blocked.retryAfterSeconds, 'Too many accounts were created from this network. Please try again later.')
  }

  const data = validateOrganizerRegistration(await readBody<unknown>(event))
  registrationIpLimiter.hit(address) // only well-formed requests reach the costly hash
  const organizer = await registerOrganizer(data)

  const { token, session } = await createSession(organizer.id, { ttlSeconds: getSessionTtlSeconds() })
  writeSessionCookie(event, token, session.expiresAt)

  setResponseStatus(event, 201)
  return { organizer, session, storage: { persistent: STORAGE.persistent } }
})
