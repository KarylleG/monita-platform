import { listParticipants } from '../../../services/participant-service.js'
import { defineOrganizerHandler } from '../../../utils/organizer-auth.js'

/**
 * GET /api/organizer/participants
 * Organizer-only: every registered participant, oldest first.
 */
export default defineOrganizerHandler(async () => {
  const participants = await listParticipants()
  return { count: participants.length, participants }
})
