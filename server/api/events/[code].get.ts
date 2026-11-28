import type { EventPreviewResponse } from '../../../shared/types/api.ts'
import { findEventByJoinCode, getPublicEventPreview } from '../../services/event-service.ts'
import { assertEventCodeAttemptsAllowed, recordFailedEventCode } from '../../utils/event-code-limits.ts'
import { notFound } from '../../utils/errors.ts'

/**
 * GET /api/events/:code
 * Public preview for the participant join page. The code may be typed in any
 * case, with spaces or without the hyphen (" merry 4821 " works).
 *
 * Returns only the event's name, description, date and whether registration
 * is open. Never reveals the organizer, the event id or anything about other
 * participants. Unknown codes are 404 EVENT_NOT_FOUND and count towards the
 * failed-code limit (429 after too many).
 */
export default defineEventHandler(async (event): Promise<EventPreviewResponse> => {
  assertEventCodeAttemptsAllowed(event)
  const record = await findEventByJoinCode(getRouterParam(event, 'code'))
  if (!record) {
    recordFailedEventCode(event)
    throw notFound('No gift exchange matches this event code', 'EVENT_NOT_FOUND')
  }
  return { event: await getPublicEventPreview(record) }
})
