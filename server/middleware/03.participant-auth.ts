import { requireParticipantAccount } from '../utils/participant-auth.ts'

/**
 * Protects every route under /api/participant before it reaches a handler,
 * including routes that do not exist, so the API surface is not revealed to
 * callers without a participant session. Only a PARTICIPANT session counts;
 * an organizer session is a different role and is rejected here.
 *
 * The path is normalised (decoded, lower-cased, duplicate slashes removed)
 * so variants such as /API//Participant cannot slip past.
 */
const PARTICIPANT_PREFIX = '/api/participant'

function normalisePath(rawPath: string): string {
  const pathname = rawPath.split('?')[0] ?? ''
  let decoded: string
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    decoded = pathname
  }
  return decoded.toLowerCase().replace(/\/{2,}/g, '/')
}

export default defineEventHandler(async (event) => {
  const path = normalisePath(event.path)
  if (path === PARTICIPANT_PREFIX || path.startsWith(`${PARTICIPANT_PREFIX}/`)) {
    await requireParticipantAccount(event)
  }
})
