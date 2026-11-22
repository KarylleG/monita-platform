import { updateParticipant } from '../../services/participant-service.js'
import { requireParticipantOwnership } from '../../utils/participant-auth.js'
import { validateParticipantUpdate } from '../../utils/participant-validation.js'

/**
 * PATCH /api/participants/:id
 * Partially updates the caller's own registration. Only the documented
 * participant fields are accepted; unknown fields are rejected.
 */
export default defineEventHandler(async (event) => {
  const participant = await requireParticipantOwnership(event)
  const changes = validateParticipantUpdate(await readBody(event))
  return { participant: await updateParticipant(participant.id, changes) }
})
