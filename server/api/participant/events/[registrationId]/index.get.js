import { getRegistrationView } from '../../../../services/participant-service.js'
import { defineOwnedRegistrationHandler } from '../../../../utils/registration-access.js'

/**
 * GET /api/participant/events/:registrationId
 * One of the signed-in participant's own registrations with its event.
 * Anyone else's registration is 404 REGISTRATION_NOT_FOUND.
 */
export default defineOwnedRegistrationHandler(async (event, { registration }) => {
  return { registration: await getRegistrationView(registration) }
})
