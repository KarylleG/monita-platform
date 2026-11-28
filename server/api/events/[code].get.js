import { findEventByJoinCode, getPublicEventPreview } from '../../services/event-service.js'
import { clientAddress, rejectRateLimited } from '../../utils/auth-rate-limits.js'
import { notFound } from '../../utils/errors.js'
import { createRateLimiter } from '../../utils/rate-limiter.js'

// Join codes are unguessable, but cap lookups anyway so nobody can scan them.
const lookupLimiter = createRateLimiter({ limit: 120, windowMs: 60 * 1000 })

/**
 * GET /api/events/:code
 * Public preview for the participant join page: the event's name,
 * description, date and whether registration is open. Never reveals the
 * organizer, the event id or anything about other participants.
 */
export default defineEventHandler(async (event) => {
  const address = clientAddress(event)
  const status = lookupLimiter.hit(address)
  if (status.limited) rejectRateLimited(event, status.retryAfterSeconds, 'Too many event lookups. Please try again shortly.')

  const record = await findEventByJoinCode(getRouterParam(event, 'code'))
  if (!record) throw notFound('No gift exchange matches this event code', 'EVENT_NOT_FOUND')
  return { event: await getPublicEventPreview(record) }
})
