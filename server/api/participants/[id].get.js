import { toPublicParticipant } from '../../services/participant-service.js'
import { requireParticipantOwnership } from '../../utils/participant-auth.js'

/**
 * GET /api/participants/:id
 * A participant may only read their own record (403 otherwise).
 */
export default defineEventHandler(async (event) => {
  const participant = await requireParticipantOwnership(event)
  return { participant: toPublicParticipant(participant) }
})
