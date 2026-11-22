import { resetAssignments } from '../../../services/assignment-service.js'
import { defineOrganizerHandler } from '../../../utils/organizer-auth.js'

/**
 * DELETE /api/organizer/assignments
 * Organizer-only: resets finalized assignments and reopens registration.
 * 409 if there is nothing to reset.
 */
export default defineOrganizerHandler(() => resetAssignments())
