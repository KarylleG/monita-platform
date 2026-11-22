import { getAssignmentForGiver } from '../../../services/assignment-service.js'
import { requireParticipantOwnership } from '../../../utils/participant-auth.js'

/**
 * GET /api/participants/:id/assignment
 * Returns the recipient the caller must buy a gift for. Participants can
 * only read their own assignment; any other :id is 403.
 */
export default defineEventHandler(async (event) => {
  const participant = await requireParticipantOwnership(event)
  return getAssignmentForGiver(participant.id)
})
