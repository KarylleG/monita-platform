import { getOrganizerAssignments } from '../../../../../services/assignment-service.ts'
import { defineOwnedEventHandler } from '../../../../../utils/event-access.ts'

/**
 * GET /api/organizer/events/:eventId/assignments
 * Draw status and every giver -> receiver pair of the organizer's own event.
 */
export default defineOwnedEventHandler((event, { ownedEvent }) => getOrganizerAssignments(ownedEvent.id))
