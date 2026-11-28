import { listOrganizerEvents } from '../../../services/event-service.js'
import { getMinParticipants } from '../../../utils/config.js'
import { defineOrganizerHandler } from '../../../utils/organizer-auth.js'

/**
 * GET /api/organizer/events
 * The signed-in organizer's own events (newest first) with participant
 * counts and draw status. Other organizers' events are never included.
 */
export default defineOrganizerHandler(async (event) => {
  const events = await listOrganizerEvents(event.context.organizer.id, { minimumRequired: getMinParticipants() })
  return { count: events.length, events }
})
