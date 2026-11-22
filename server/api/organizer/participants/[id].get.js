import { getParticipant } from '../../../services/participant-service.js'
import { defineOrganizerHandler } from '../../../utils/organizer-auth.js'

/**
 * GET /api/organizer/participants/:id
 * Organizer-only: full details of one participant (404 if unknown).
 */
export default defineOrganizerHandler(async (event) => {
  return { participant: await getParticipant(getRouterParam(event, 'id')) }
})
