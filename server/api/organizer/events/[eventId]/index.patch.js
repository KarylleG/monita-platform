import { getEventSummary, updateEventDetails } from '../../../../services/event-service.js'
import { defineOwnedEventHandler } from '../../../../utils/event-access.js'
import { validateEventUpdate } from '../../../../utils/event-validation.js'

/**
 * PATCH /api/organizer/events/:eventId
 * Lets the owner change the event's display name, description or exchange
 * date. The access code stays exactly the same, so invite links, participant
 * registrations and the draw are unaffected. Sending `joinCode` (or any other
 * unknown field) is a 400 validation error.
 */
export default defineOwnedEventHandler(async (event, { ownedEvent, minimumRequired }) => {
  const changes = validateEventUpdate(await readBody(event))
  const updated = await updateEventDetails(ownedEvent.id, changes)
  return { event: await getEventSummary(updated, { minimumRequired }) }
})
