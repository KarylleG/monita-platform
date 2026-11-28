import { createEvent, findEventById, getEventSummary } from '../../../services/event-service.ts'
import { getMinParticipants } from '../../../utils/config.ts'
import { validateEventCreation } from '../../../utils/event-validation.ts'
import { defineOrganizerHandler } from '../../../utils/organizer-auth.ts'

/**
 * POST /api/organizer/events
 * Creates an event owned by the signed-in organizer (201). The owner and
 * join code are set by the server; clients cannot choose them.
 */
export default defineOrganizerHandler(async (event) => {
  const data = validateEventCreation(await readBody(event))
  const created = await createEvent(event.context.organizer.id, data)
  const record = await findEventById(created.id)
  setResponseStatus(event, 201)
  return { event: await getEventSummary(record, { minimumRequired: getMinParticipants() }) }
})
