import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { getHeader } from 'h3'
import type { H3Event } from 'h3'

/**
 * Access-token helpers.
 *
 * Participant tokens are 256-bit random values handed out once at
 * registration. Only their SHA-256 hash is stored, so a leaked data store
 * does not leak usable credentials.
 */

const TOKEN_BYTES = 32
// The auth scheme is case-insensitive (RFC 7235); the token itself is not.
const BEARER_PATTERN = /^[Bb][Ee][Aa][Rr][Ee][Rr] ([A-Za-z0-9._~+/=-]+)$/

export function generateAccessToken(): string {
  return randomBytes(TOKEN_BYTES).toString('base64url')
}

export function hashToken(token: string): string {
  return createHash('sha256').update(String(token), 'utf8').digest('hex')
}

/**
 * Constant-time string comparison. Both inputs are hashed first so the
 * comparison never short-circuits on length differences.
 */
export function safeEqual(a: unknown, b: unknown): boolean {
  const left = createHash('sha256').update(String(a), 'utf8').digest()
  const right = createHash('sha256').update(String(b), 'utf8').digest()
  return timingSafeEqual(left, right)
}

/** Returns the token from an `Authorization: Bearer <token>` header, or null. */
export function getBearerToken(event: H3Event): string | null {
  const header = getHeader(event, 'authorization')
  if (typeof header !== 'string') return null
  const match = BEARER_PATTERN.exec(header.trim())
  return match?.[1] ?? null
}
