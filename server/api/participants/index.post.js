import { registerParticipant } from '../../services/participant-service.js'
import { validateParticipantRegistration } from '../../utils/participant-validation.js'

/**
 * POST /api/participants
 * Public registration. Responds 201 with the participant and a personal
 * access token. The token is shown only once; the participant must keep it
 * to view or change their registration and to see their assignment.
 */
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const data = validateParticipantRegistration(body)
  const { participant, accessToken } = await registerParticipant(data)

  setResponseStatus(event, 201)
  return { participant, accessToken }
})
