import { withdrawRegistration } from '../../../../services/participant-service.ts'
import { defineOwnedRegistrationHandler } from '../../../../utils/registration-access.ts'

/**
 * DELETE /api/participant/events/:registrationId
 * Leaves this event (204). The account and its other events stay.
 * 409 ASSIGNMENTS_FINALIZED once names have been drawn.
 */
export default defineOwnedRegistrationHandler(async (event, { registration }): Promise<null> => {
  await withdrawRegistration(registration)
  setResponseStatus(event, 204)
  return null
})
