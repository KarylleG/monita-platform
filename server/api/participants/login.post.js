import { authenticateParticipant } from '../../services/participant-access-service.js'
import { getParticipantEventInfo, toPublicParticipant } from '../../services/participant-service.js'
import { createParticipantSession } from '../../services/participant-session-service.js'
import {
  clientAddress,
  participantLoginAccountLimiter,
  participantLoginIpLimiter,
  rejectRateLimited
} from '../../utils/auth-rate-limits.js'
import { invalidCredentials } from '../../utils/errors.js'
import { validateParticipantLogin } from '../../utils/participant-validation.js'

const TOO_MANY = 'Too many failed sign-in attempts. Please wait a few minutes and try again.'
const INCORRECT = 'Email or personal access code is incorrect'

/**
 * POST /api/participants/login   { email, accessCode }
 * Participant sign-in with the email they registered with and their
 * personal access code (e.g. "GIFT-7319"; case, spaces and the hyphen are
 * forgiven). Returns the participant, the name of their event and a new
 * session token to send as `Authorization: Bearer <accessToken>`.
 *
 * - 401 INVALID_CREDENTIALS, identical for an unknown email, a wrong code,
 *   a malformed code, or an event code typed by mistake.
 * - 429 after 5 failures per email and address, or 30 per address, within
 *   15 minutes.
 * Organizers cannot sign in here; event codes are not personal codes.
 */
export default defineEventHandler(async (event) => {
  const { email, accessCode } = validateParticipantLogin(await readBody(event))
  const address = clientAddress(event)
  const accountKey = `${email}|${address}`

  for (const [limiter, key] of [[participantLoginAccountLimiter, accountKey], [participantLoginIpLimiter, address]]) {
    const status = limiter.check(key)
    if (status.limited) rejectRateLimited(event, status.retryAfterSeconds, TOO_MANY)
  }

  const participant = await authenticateParticipant(email, accessCode)
  if (!participant) {
    participantLoginAccountLimiter.hit(accountKey)
    participantLoginIpLimiter.hit(address)
    throw invalidCredentials(INCORRECT)
  }
  participantLoginAccountLimiter.reset(accountKey)

  const session = await createParticipantSession(participant.id)
  return {
    participant: { ...toPublicParticipant(participant), event: await getParticipantEventInfo(participant) },
    accessToken: session.token,
    session: { expiresAt: session.expiresAt }
  }
})
