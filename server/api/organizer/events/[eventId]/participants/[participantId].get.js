import { getEventParticipant } from '../../../../../services/participant-service.js'
import { defineOwnedEventHandler } from '../../../../../utils/event-access.js'

/**
 * GET /api/organizer/events/:eventId/participants/:participantId
 * Full details of one participant of the organizer's own event. A
 * participant id from any other event is 404, like an unknown id.
 */
export default defineOwnedEventHandler(async (event, { ownedEvent }) => {
  return { participant: await getEventParticipant(ownedEvent.id, getRouterParam(event, 'participantId')) }
})
