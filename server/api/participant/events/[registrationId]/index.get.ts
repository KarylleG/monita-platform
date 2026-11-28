import type { RegistrationResponse } from '../../../../../shared/types/api.ts'
import { getRegistrationView } from '../../../../services/participant-service.ts'
import { defineOwnedRegistrationHandler } from '../../../../utils/registration-access.ts'

/**
 * GET /api/participant/events/:registrationId
 * One of the signed-in participant's own registrations with its event.
 * Anyone else's registration is 404 REGISTRATION_NOT_FOUND.
 */
export default defineOwnedRegistrationHandler(async (event, { registration }): Promise<RegistrationResponse> => {
  return { registration: await getRegistrationView(registration) }
})
