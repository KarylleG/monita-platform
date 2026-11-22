import { getOrganizerAssignments } from '../../../services/assignment-service.js'
import { defineOrganizerHandler } from '../../../utils/organizer-auth.js'

/**
 * GET /api/organizer/assignments
 * Organizer-only: draw status and every giver -> receiver pair.
 */
export default defineOrganizerHandler(() => getOrganizerAssignments())
