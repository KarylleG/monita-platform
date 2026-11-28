import { getEventSummary } from '../../../../services/event-service.js'
import { defineOwnedEventHandler } from '../../../../utils/event-access.js'

/**
 * GET /api/organizer/events/:eventId
 * One of the organizer's own events with registration count and draw
 * status. 404 EVENT_NOT_FOUND for unknown events and other organizers' events.
 */
export default defineOwnedEventHandler(async (event, { ownedEvent, minimumRequired }) => {
  return { event: await getEventSummary(ownedEvent, { minimumRequired }) }
})
