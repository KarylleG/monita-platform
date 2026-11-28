import type { ParticipantListResponse } from '../../../../../../shared/types/api.ts'
import { listEventParticipants } from '../../../../../services/participant-service.ts'
import { defineOwnedEventHandler } from '../../../../../utils/event-access.ts'

/**
 * GET /api/organizer/events/:eventId/participants
 * Every participant of one of the organizer's own events, oldest first.
 */
export default defineOwnedEventHandler(async (event, { ownedEvent }): Promise<ParticipantListResponse> => {
  const participants = await listEventParticipants(ownedEvent.id)
  return { count: participants.length, participants }
})
