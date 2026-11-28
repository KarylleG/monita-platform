import { listEventParticipants } from '../../../../../services/participant-service.js'
import { defineOwnedEventHandler } from '../../../../../utils/event-access.js'

/**
 * GET /api/organizer/events/:eventId/participants
 * Every participant of one of the organizer's own events, oldest first.
 */
export default defineOwnedEventHandler(async (event, { ownedEvent }) => {
  const participants = await listEventParticipants(ownedEvent.id)
  return { count: participants.length, participants }
})
