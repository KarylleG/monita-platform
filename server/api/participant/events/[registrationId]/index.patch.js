import { updateRegistration } from '../../../../services/participant-service.ts'
import { validateRegistrationUpdate } from '../../../../utils/participant-validation.ts'
import { defineOwnedRegistrationHandler } from '../../../../utils/registration-access.ts'

/**
 * PATCH /api/participant/events/:registrationId   { wishlist?, dislikes?, notes? }
 * Updates the wishlist, dislikes or notes for this one event only. Other
 * events the participant joined are not affected.
 */
export default defineOwnedRegistrationHandler(async (event, { registration }) => {
  const changes = validateRegistrationUpdate(await readBody(event))
  return { registration: await updateRegistration(registration, changes) }
})
