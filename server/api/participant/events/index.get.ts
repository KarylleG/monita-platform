import type { RegistrationListResponse } from '../../../../shared/types/api.ts'
import { listAccountRegistrations } from '../../../services/participant-service.ts'
import { defineParticipantHandler } from '../../../utils/participant-auth.ts'

/**
 * GET /api/participant/events
 * "My Gift Exchanges": every event the signed-in participant has joined,
 * newest first, each with its own wishlist and the event's name, date and
 * status (registration open, names drawn).
 */
export default defineParticipantHandler(async (event, account): Promise<RegistrationListResponse> => {
  const registrations = await listAccountRegistrations(account.id)
  return { count: registrations.length, registrations }
})
