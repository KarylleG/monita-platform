import type { ProfileResponse } from '../../../shared/types/api.ts'
import { defineParticipantHandler } from '../../utils/participant-auth.ts'

/**
 * GET /api/participant/profile
 * The signed-in participant's own account (from the session cookie; no id is
 * taken from the request). Never includes the password hash or status.
 */
export default defineParticipantHandler((event, account): ProfileResponse => ({ account }))
