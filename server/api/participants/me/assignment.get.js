import { getAssignmentForGiver } from '../../../services/assignment-service.js'
import { requireParticipant } from '../../../utils/participant-auth.js'

/**
 * GET /api/participants/me/assignment
 * Convenience alias: the assignment of the participant owning the token.
 */
export default defineEventHandler(async (event) => {
  const participant = await requireParticipant(event)
  return getAssignmentForGiver(participant.id)
})
