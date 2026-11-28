import type { EventResponse } from '../../../../shared/types/api.ts'
import { createEvent, findEventById, getEventSummary } from '../../../services/event-service.ts'
import { getMinParticipants } from '../../../utils/config.ts'
import { notFound } from '../../../utils/errors.ts'
import { validateEventCreation } from '../../../utils/event-validation.ts'
import { defineOrganizerHandler } from '../../../utils/organizer-auth.ts'

/**
 * POST /api/organizer/events
 * Creates an event owned by the signed-in organizer (201). The owner and
 * join code are set by the server; clients cannot choose them.
 */
export default defineOrganizerHandler(async (event, organizer): Promise<EventResponse> => {
  const data = validateEventCreation(await readBody<unknown>(event))
  const created = await createEvent(organizer.id, data)
  const record = await findEventById(created.id)
  // Deleted by a concurrent request right after it was created.
  if (!record) throw notFound('Event not found', 'EVENT_NOT_FOUND')
  setResponseStatus(event, 201)
  return { event: await getEventSummary(record, { minimumRequired: getMinParticipants() }) }
})
