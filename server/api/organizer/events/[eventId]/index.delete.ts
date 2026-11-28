import { deleteEvent } from '../../../../services/event-service.ts'
import { defineOwnedEventHandler } from '../../../../utils/event-access.ts'

/**
 * DELETE /api/organizer/events/:eventId
 * Deletes one of the organizer's own events together with its participants
 * and draw (204). Their access tokens stop working immediately.
 */
export default defineOwnedEventHandler(async (event, { ownedEvent }): Promise<null> => {
  await deleteEvent(ownedEvent.id)
  setResponseStatus(event, 204)
  return null
})
