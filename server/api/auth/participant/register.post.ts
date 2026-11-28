import type { ParticipantRegistrationResponse } from '../../../../shared/types/api.ts'
import { STORAGE } from '../../../repositories/index.ts'
import { registerParticipantAccount } from '../../../services/participant-account-service.ts'
import { createParticipantSession } from '../../../services/participant-session-service.ts'
import { validateAccountRegistration } from '../../../utils/account-validation.ts'
import { clientAddress, participantRegistrationIpLimiter, rejectRateLimited } from '../../../utils/auth-rate-limits.ts'
import { writeParticipantSessionCookie } from '../../../utils/participant-session-cookie.ts'

/**
 * POST /api/auth/participant/register   { fullName, email, password, confirmPassword }
 * Public. Creates a participant account (one per person, usable for any
 * number of gift exchanges) and signs it in (201 + participant session
 * cookie). 400 for invalid input, 409 EMAIL_ALREADY_REGISTERED, 429 when this
 * address created too many accounts recently.
 *
 * `storage.persistent` says honestly whether the account survives a server
 * restart (it does not while the temporary in-memory storage is active).
 */
export default defineEventHandler(async (event): Promise<ParticipantRegistrationResponse> => {
  const address = clientAddress(event)
  const blocked = participantRegistrationIpLimiter.check(address)
  if (blocked.limited) {
    rejectRateLimited(event, blocked.retryAfterSeconds, 'Too many accounts were created from this network. Please try again later.')
  }

  const data = validateAccountRegistration(await readBody<unknown>(event))
  participantRegistrationIpLimiter.hit(address) // only well-formed requests reach the costly hash
  const account = await registerParticipantAccount(data)

  const { token, session } = await createParticipantSession(account.id, { persistent: false })
  writeParticipantSessionCookie(event, token, session)

  setResponseStatus(event, 201)
  return { account, session, storage: { persistent: STORAGE.persistent } }
})
