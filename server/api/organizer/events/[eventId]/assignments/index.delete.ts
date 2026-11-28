import type { AssignmentResetResult } from '../../../../../../shared/types/api.ts'
import { resetAssignments } from '../../../../../services/assignment-service.ts'
import { defineOwnedEventHandler } from '../../../../../utils/event-access.ts'

/**
 * DELETE /api/organizer/events/:eventId/assignments
 * Resets the organizer's own finalized draw and reopens registration.
 * 409 if there is nothing to reset.
 */
export default defineOwnedEventHandler((event, { ownedEvent }): Promise<AssignmentResetResult> => resetAssignments(ownedEvent.id))
