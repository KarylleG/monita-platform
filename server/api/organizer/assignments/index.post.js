import { generateAssignments } from '../../../services/assignment-service.js'
import { defineOrganizerHandler } from '../../../utils/organizer-auth.js'

/**
 * POST /api/organizer/assignments
 * Organizer-only: draws and finalizes assignments (201).
 * 409 if already finalized, 422 if there are too few participants.
 */
export default defineOrganizerHandler(async (event) => {
  const result = await generateAssignments()
  setResponseStatus(event, 201)
  return result
})
