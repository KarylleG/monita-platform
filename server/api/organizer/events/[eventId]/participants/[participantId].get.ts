import type { ParticipantResponse } from '../../../../../../shared/types/api.ts'
import { getEventParticipant } from '../../../../../services/participant-service.ts'
import { defineOwnedEventHandler } from '../../../../../utils/event-access.ts'

/**
 * GET /api/organizer/events/:eventId/participants/:participantId
 * Full details of one participant of the organizer's own event. A
 * participant id from any other event is 404, like an unknown id.
 */
export default defineOwnedEventHandler(async (event, { ownedEvent }): Promise<ParticipantResponse> => {
  return { participant: await getEventParticipant(ownedEvent.id, getRouterParam(event, 'participantId')) }
})
