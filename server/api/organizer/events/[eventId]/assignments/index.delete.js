import { resetAssignments } from '../../../../../services/assignment-service.js'
import { defineOwnedEventHandler } from '../../../../../utils/event-access.js'

/**
 * DELETE /api/organizer/events/:eventId/assignments
 * Resets the organizer's own finalized draw and reopens registration.
 * 409 if there is nothing to reset.
 */
export default defineOwnedEventHandler((event, { ownedEvent }) => resetAssignments(ownedEvent.id))
