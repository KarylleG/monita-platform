import { getAssignmentStatus } from '../../../services/assignment-service.js'
import { countParticipants } from '../../../services/participant-service.js'
import { getMinParticipants } from '../../../utils/config.js'
import { defineOrganizerHandler } from '../../../utils/organizer-auth.js'

/**
 * GET /api/organizer/participants/count
 * Organizer-only: registration count and whether a draw can be generated.
 */
export default defineOrganizerHandler(async () => {
  const [count, status] = await Promise.all([countParticipants(), getAssignmentStatus()])
  const minimumRequired = getMinParticipants()
  return {
    count,
    minimumRequired,
    assignmentsFinalized: status.finalized,
    canGenerate: !status.finalized && count >= minimumRequired
  }
})
