import { getRequestIP, setResponseHeader } from 'h3'
import type { H3Event } from 'h3'
import { tooManyRequests } from './errors.ts'
import { createRateLimiter } from './rate-limiter.ts'
import type { RateLimiter } from './rate-limiter.ts'

/**
 * Rate limits for the public organizer authentication endpoints.
 *
 * - Login, per email + IP: 5 failed attempts per 15 minutes. This stops
 *   password guessing against one account without letting a stranger lock
 *   the owner out from a different network.
 * - Login, per IP: 50 failed attempts per 15 minutes, against credential
 *   stuffing across many accounts.
 * - Registration, per IP: 20 accounts per 15 minutes (each one costs an
 *   Argon2id hash, so this also caps CPU use).
 *
 * Login attempts are counted BEFORE the password is checked, so requests sent
 * at the same moment cannot all slip under the limit (see withLoginLimits).
 * Successful logins clear the per-account counter and do not use up the
 * per-IP one.
 */
const FIFTEEN_MINUTES = 15 * 60 * 1000

export const loginAccountLimiter = createRateLimiter({ limit: 5, windowMs: FIFTEEN_MINUTES })
export const loginIpLimiter = createRateLimiter({ limit: 50, windowMs: FIFTEEN_MINUTES })
export const registrationIpLimiter = createRateLimiter({ limit: 20, windowMs: FIFTEEN_MINUTES })

// Participant accounts (email + password): same limits as organizers, with
// separate counters so one role cannot lock out the other.
export const participantLoginAccountLimiter = createRateLimiter({ limit: 5, windowMs: FIFTEEN_MINUTES })
export const participantLoginIpLimiter = createRateLimiter({ limit: 50, windowMs: FIFTEEN_MINUTES })
export const participantRegistrationIpLimiter = createRateLimiter({ limit: 20, windowMs: FIFTEEN_MINUTES })

/**
 * The client address as seen by this server. Proxy headers are ignored on
 * purpose because they are trivially spoofed; behind a trusted reverse
 * proxy, configure it to pass the real address and adjust this one place.
 */
export function clientAddress(event: H3Event): string {
  return getRequestIP(event, { xForwardedFor: false }) ?? 'unknown'
}

/** Throws 429 with a Retry-After header. */
export function rejectRateLimited(event: H3Event, retryAfterSeconds: number, message?: string): never {
  setResponseHeader(event, 'Retry-After', retryAfterSeconds)
  throw tooManyRequests(message, { retryAfterSeconds })
}

const TOO_MANY_LOGINS = 'Too many failed sign-in attempts. Please wait a few minutes and try again.'

/**
 * Runs `authenticate` within the login limits; it resolves to null for wrong
 * credentials. The check and the count happen without an await in between, so
 * parallel guesses are limited exactly like consecutive ones. Only wrong
 * credentials stay counted: a success or an unexpected error (such as the
 * database being unavailable) gives its attempt back.
 */
export async function withLoginLimits<T>(
  event: H3Event,
  { account, ip }: { account: RateLimiter, ip: RateLimiter },
  email: string,
  authenticate: () => Promise<T | null>
): Promise<T | null> {
  const address = clientAddress(event)
  const accountKey = `${email}|${address}`

  for (const status of [account.check(accountKey), ip.check(address)]) {
    if (status.limited) rejectRateLimited(event, status.retryAfterSeconds, TOO_MANY_LOGINS)
  }
  account.hit(accountKey)
  ip.hit(address)

  let result: T | null
  try {
    result = await authenticate()
  } catch (error) {
    account.release(accountKey)
    ip.release(address)
    throw error
  }
  if (result) {
    account.reset(accountKey)
    ip.release(address)
  }
  return result
}
