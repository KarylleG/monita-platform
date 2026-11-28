import { joinEvent } from '../../../services/participant-service.js'
import { assertEventCodeAttemptsAllowed, recordFailedEventCode } from '../../../utils/event-code-limits.js'
import { defineParticipantHandler } from '../../../utils/participant-auth.js'
import { validateJoinEvent } from '../../../utils/participant-validation.js'

/**
 * POST /api/participant/events   { eventCode, wishlist?, dislikes?, notes? }
 * Joins the event behind an event access code (e.g. "MERRY-4821"; case,
 * spaces and the hyphen are forgiven) with the signed-in account. Responds
 * 201 with the new registration and its event.
 *
 * - 404 EVENT_NOT_FOUND for an unknown code (counts towards the failed-code
 *   limit, 429 after too many).
 * - 409 ALREADY_JOINED (details.registrationId) or REGISTRATION_CLOSED.
 */
export default defineParticipantHandler(async (event) => {
  assertEventCodeAttemptsAllowed(event)
  const data = validateJoinEvent(await readBody(event))
  try {
    const registration = await joinEvent(event.context.participantAccount, data)
    setResponseStatus(event, 201)
    return { registration }
  } catch (error) {
    if (error?.data?.code === 'EVENT_NOT_FOUND') recordFailedEventCode(event)
    throw error
  }
})
