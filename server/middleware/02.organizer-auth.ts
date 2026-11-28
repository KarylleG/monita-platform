import { requireOrganizer } from '../utils/organizer-auth.ts'

/**
 * Protects every route under /api/organizer before it reaches a handler,
 * including routes that do not exist (so the API surface is not revealed
 * to unauthenticated callers).
 *
 * The path is normalised (decoded, lower-cased, duplicate slashes removed)
 * so variants such as /API//Organizer or %6Frganizer cannot slip past.
 */
const ORGANIZER_PREFIX = '/api/organizer'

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
  if (path === ORGANIZER_PREFIX || path.startsWith(`${ORGANIZER_PREFIX}/`)) {
    await requireOrganizer(event)
  }
})
