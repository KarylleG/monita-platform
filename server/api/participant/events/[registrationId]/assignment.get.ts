import type { GiverAssignment } from '../../../../../shared/types/api.ts'
import { getAssignmentForGiver } from '../../../../services/assignment-service.ts'
import { defineOwnedRegistrationHandler } from '../../../../utils/registration-access.ts'

/**
 * GET /api/participant/events/:registrationId/assignment
 * The recipient the participant gives to IN THIS EVENT: name and gift
 * preferences only. 404 while names have not been drawn. Never reveals who
 * gives to the participant, nor anything from another event.
 */
export default defineOwnedRegistrationHandler((event, { registration }): Promise<GiverAssignment> => getAssignmentForGiver(registration))
