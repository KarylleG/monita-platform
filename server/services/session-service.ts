import type { OrganizerSessionInfo, OrganizerSessionResponse } from '../../shared/types/api.ts'
import type { SessionRecord } from '../repositories/contracts.ts'
import { sessionRepository } from '../repositories/index.ts'
import { generateAccessToken, hashToken } from '../utils/tokens.ts'
import { findOrganizer } from './organizer-account-service.ts'

/**
 * Server-managed organizer sessions.
 *
 * A session is a 256-bit random token handed to the browser in an HttpOnly
 * cookie (see utils/organizer-session-cookie.ts). Only its SHA-256 hash is
 * stored, so a leaked session store cannot be replayed. Sessions have an
 * absolute expiry and are rejected (and deleted) from that moment on.
 *
 * Storage goes through the session repository; it is in memory today, so a
 * server restart signs everyone out.
 */

/** A new session: the plain token goes into the cookie and is never stored. */
export interface CreatedOrganizerSession {
  token: string
  session: OrganizerSessionInfo
}

// Cookie values longer than this cannot be ours; skip hashing them.
const MAX_TOKEN_LENGTH = 128

const nowIso = (): string => new Date().toISOString()

const usable = (token: unknown): token is string =>
  typeof token === 'string' && token.length > 0 && token.length <= MAX_TOKEN_LENGTH

/** What the API may reveal about a session: never its id or token hash. */
const toPublicSession = ({ createdAt, expiresAt }: SessionRecord): OrganizerSessionInfo => ({ createdAt, expiresAt })

/** Starts a session for an organizer. */
export async function createSession(organizerId: string, { ttlSeconds }: { ttlSeconds: number }): Promise<CreatedOrganizerSession> {
  await sessionRepository.deleteExpired(nowIso()) // opportunistic clean-up
  const token = generateAccessToken()
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString()
  const session = await sessionRepository.create({ organizerId, tokenHash: hashToken(token), expiresAt })
  return { token, session: toPublicSession(session) }
}

/**
 * Resolves a cookie token to its live session and organizer.
 * Returns null for missing, unknown, expired or orphaned sessions; expired
 * and orphaned ones are deleted on the way.
 */
export async function resolveSession(token: unknown): Promise<OrganizerSessionResponse | null> {
  if (!usable(token)) return null

  const session = await sessionRepository.findByTokenHash(hashToken(token))
  if (!session) return null

  if (session.expiresAt <= nowIso()) {
    await sessionRepository.delete(session.id)
    return null
  }

  const organizer = await findOrganizer(session.organizerId)
  if (!organizer) {
    await sessionRepository.delete(session.id)
    return null
  }
  return { session: toPublicSession(session), organizer }
}

/** Ends the session behind a token. Unknown tokens are ignored. */
export async function revokeSession(token: unknown): Promise<boolean> {
  if (!usable(token)) return false
  const session = await sessionRepository.findByTokenHash(hashToken(token))
  return session ? sessionRepository.delete(session.id) : false
}

/** Ends every session of one organizer (e.g. after a password change). */
export async function revokeAllSessions(organizerId: string): Promise<number> {
  return sessionRepository.deleteByOrganizerId(organizerId)
}
