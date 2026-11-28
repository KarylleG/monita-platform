import { listOrganizerEvents } from '../../../services/event-service.ts'
import { getMinParticipants } from '../../../utils/config.ts'
import { defineOrganizerHandler } from '../../../utils/organizer-auth.ts'

/**
 * GET /api/organizer/events
 * The signed-in organizer's own events (newest first) with participant
 * counts and draw status. Other organizers' events are never included.
 */
export default defineOrganizerHandler(async (event) => {
  const events = await listOrganizerEvents(event.context.organizer.id, { minimumRequired: getMinParticipants() })
  return { count: events.length, events }
})
