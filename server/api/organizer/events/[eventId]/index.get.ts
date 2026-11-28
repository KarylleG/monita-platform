import type { EventResponse } from '../../../../../shared/types/api.ts'
import { getEventSummary } from '../../../../services/event-service.ts'
import { defineOwnedEventHandler } from '../../../../utils/event-access.ts'

/**
 * GET /api/organizer/events/:eventId
 * One of the organizer's own events with registration count and draw
 * status. 404 EVENT_NOT_FOUND for unknown events and other organizers' events.
 */
export default defineOwnedEventHandler(async (event, { ownedEvent, minimumRequired }): Promise<EventResponse> => {
  return { event: await getEventSummary(ownedEvent, { minimumRequired }) }
})
