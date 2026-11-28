import type { H3Event } from 'h3'
import { clientAddress, rejectRateLimited } from './auth-rate-limits.ts'
import { createRateLimiter } from './rate-limiter.ts'

/**
 * Guessing protection for memorable event codes.
 *
 * WORD-4DIGITS codes are easy to type and remember, which also makes them
 * far easier to guess than long random ones. Every place that accepts a
 * code from the public (the event preview and participant registration)
 * shares one counter of FAILED attempts per client address: 30 unknown
 * codes per 15 minutes, then 429 with Retry-After. Correct codes never
 * count, so real participants are not affected.
 *
 * Like the other limiters this is in memory and per server process.
 */
const failedCodeLimiter = createRateLimiter({ limit: 30, windowMs: 15 * 60 * 1000 })

const MESSAGE = 'Too many incorrect event codes. Please check the code with your organizer and try again later.'

/** Throws 429 when this client has guessed too many wrong codes recently. */
export function assertEventCodeAttemptsAllowed(event: H3Event): void {
  const status = failedCodeLimiter.check(clientAddress(event))
  if (status.limited) rejectRateLimited(event, status.retryAfterSeconds, MESSAGE)
}

/** Counts one unknown or malformed code for this client. */
export function recordFailedEventCode(event: H3Event): void {
  failedCodeLimiter.hit(clientAddress(event))
}
