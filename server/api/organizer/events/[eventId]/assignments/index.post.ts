import type { OrganizerAssignments } from '../../../../../../shared/types/api.ts'
import { generateAssignments } from '../../../../../services/assignment-service.ts'
import { defineOwnedEventHandler } from '../../../../../utils/event-access.ts'

/**
 * POST /api/organizer/events/:eventId/assignments
 * Draws and finalizes assignments for the organizer's own event (201).
 * 409 if already finalized, 422 if there are too few participants.
 */
export default defineOwnedEventHandler(async (event, { ownedEvent, minimumRequired }): Promise<OrganizerAssignments> => {
  const result = await generateAssignments(ownedEvent.id, { minimumRequired })
  setResponseStatus(event, 201)
  return result
})
