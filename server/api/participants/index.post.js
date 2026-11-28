import { registerParticipant } from '../../services/participant-service.js'
import { validateParticipantRegistration } from '../../utils/participant-validation.js'

/**
 * POST /api/participants
 * Public registration into the event identified by `eventCode`. Responds 201
 * with the participant, a personal access token and the event's name. The
 * token is shown only once; the participant must keep it to view or change
 * their registration and to see their assignment.
 * 404 EVENT_NOT_FOUND for an unknown code, 409 when registration is closed
 * or the email already joined this event.
 */
export default defineEventHandler(async (event) => {
  const data = validateParticipantRegistration(await readBody(event))
  const { participant, accessToken, event: joined } = await registerParticipant(data)

  setResponseStatus(event, 201)
  return { participant, accessToken, event: { name: joined.name, exchangeDate: joined.exchangeDate } }
})
