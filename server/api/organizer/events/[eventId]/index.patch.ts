import type { EventResponse } from '../../../../../shared/types/api.ts'
import { getEventSummary, updateEventDetails } from '../../../../services/event-service.ts'
import { notFound } from '../../../../utils/errors.ts'
import { defineOwnedEventHandler } from '../../../../utils/event-access.ts'
import { validateEventUpdate } from '../../../../utils/event-validation.ts'

/**
 * PATCH /api/organizer/events/:eventId
 * Lets the owner change the event's display name, description or exchange
 * date. The access code stays exactly the same, so invite links, participant
 * registrations and the draw are unaffected. Sending `joinCode` (or any other
 * unknown field) is a 400 validation error.
 */
export default defineOwnedEventHandler(async (event, { ownedEvent, minimumRequired }): Promise<EventResponse> => {
  const changes = validateEventUpdate(await readBody<unknown>(event), ownedEvent)
  const updated = await updateEventDetails(ownedEvent.id, changes)
  // Deleted by a concurrent request after the ownership check.
  if (!updated) throw notFound('Event not found', 'EVENT_NOT_FOUND')
  return { event: await getEventSummary(updated, { minimumRequired }) }
})
