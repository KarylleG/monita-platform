import type { ProfileResponse } from '../../../shared/types/api.ts'
import { updateParticipantProfile } from '../../services/participant-account-service.ts'
import { validateProfileUpdate } from '../../utils/account-validation.ts'
import { defineParticipantHandler } from '../../utils/participant-auth.ts'

/**
 * PATCH /api/participant/profile   { fullName }
 * Updates the signed-in participant's own name (2-100 characters). The email,
 * password and account status cannot be changed here; any other field is
 * rejected as unknown. The new name also appears on their registrations.
 */
export default defineParticipantHandler(async (event, account): Promise<ProfileResponse> => {
  const changes = validateProfileUpdate(await readBody<unknown>(event))
  const updated = await updateParticipantProfile(account.id, changes)
  event.context.participantAccount = updated
  return { account: updated }
})
