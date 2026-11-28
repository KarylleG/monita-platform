import { getParticipantEventInfo, toPublicParticipant } from '../../services/participant-service.js'
import { requireParticipant } from '../../utils/participant-auth.js'

/**
 * GET /api/participants/me
 * Returns the participant identified by the bearer token, with the name and
 * date of the event they joined.
 */
export default defineEventHandler(async (event) => {
  const participant = await requireParticipant(event)
  return {
    participant: { ...toPublicParticipant(participant), event: await getParticipantEventInfo(participant) }
  }
})
