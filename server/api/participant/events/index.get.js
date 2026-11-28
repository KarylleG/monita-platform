import { listAccountRegistrations } from '../../../services/participant-service.js'
import { defineParticipantHandler } from '../../../utils/participant-auth.js'

/**
 * GET /api/participant/events
 * "My Gift Exchanges": every event the signed-in participant has joined,
 * newest first, each with its own wishlist and the event's name, date and
 * status (registration open, names drawn).
 */
export default defineParticipantHandler(async (event) => {
  const registrations = await listAccountRegistrations(event.context.participantAccount.id)
  return { count: registrations.length, registrations }
})
