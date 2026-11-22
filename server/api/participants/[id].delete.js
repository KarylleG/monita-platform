import { deleteParticipant } from '../../services/participant-service.js'
import { requireParticipantOwnership } from '../../utils/participant-auth.js'

/**
 * DELETE /api/participants/:id
 * Withdraws the caller's own registration. Responds 204 No Content.
 * The access token stops working immediately afterwards.
 */
export default defineEventHandler(async (event) => {
  const participant = await requireParticipantOwnership(event)
  await deleteParticipant(participant.id)
  setResponseStatus(event, 204)
  return null
})
