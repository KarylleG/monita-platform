import type { ParticipantSessionInfo, ParticipantSessionResponse } from '../../shared/types/api.ts'
import type { ParticipantSessionRecord } from '../repositories/contracts.ts'
import { participantSessionRepository } from '../repositories/index.ts'
import { generateAccessToken, hashToken } from '../utils/tokens.ts'
import { findParticipantAccount } from './participant-account-service.ts'

/**
 * Participant sessions, one per sign-in, belonging to a participant ACCOUNT.
 *
 * Works like organizer sessions (session-service.ts) but is completely
 * separate: its own storage, its own cookie (utils/participant-session-cookie.ts)
 * and its own endpoints, so an organizer session never counts as a
 * participant session or the other way round.
 *
 * - A 256-bit random token goes into an HttpOnly cookie; only its SHA-256
 *   hash is stored, never the token itself.
 * - "Keep me signed in" sessions last PERSISTENT_TTL_DAYS; others last
 *   SESSION_TTL_HOURS (and their cookie also ends when the browser closes).
 * - Expired sessions are rejected from the exact moment of expiry.
 */
export const SESSION_TTL_HOURS = 12
export const PERSISTENT_TTL_DAYS = 30
const MAX_TOKEN_LENGTH = 128

/** A new session: the plain token goes into the cookie and is never stored. */
export interface CreatedParticipantSession {
  token: string
  session: ParticipantSessionInfo
}

const nowIso = (): string => new Date().toISOString()
const usable = (token: unknown): token is string =>
  typeof token === 'string' && token.length > 0 && token.length <= MAX_TOKEN_LENGTH
const toPublicSession = ({ createdAt, expiresAt, persistent }: ParticipantSessionRecord): ParticipantSessionInfo =>
  ({ createdAt, expiresAt, persistent })

/** Starts a session for an account and returns the plain token for the cookie. */
export async function createParticipantSession(
  accountId: string,
  { persistent = false }: { persistent?: boolean } = {}
): Promise<CreatedParticipantSession> {
  await participantSessionRepository.deleteExpired(nowIso()) // opportunistic clean-up
  const ttlMs = persistent ? PERSISTENT_TTL_DAYS * 24 * 3_600_000 : SESSION_TTL_HOURS * 3_600_000
  const token = generateAccessToken()
  const session = await participantSessionRepository.create({
    accountId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + ttlMs).toISOString(),
    persistent
  })
  return { token, session: toPublicSession(session) }
}

/**
 * Resolves a cookie token to { account, session }, or null for unknown,
 * expired or orphaned sessions (which are deleted on the way).
 */
export async function resolveParticipantSession(token: unknown): Promise<ParticipantSessionResponse | null> {
  if (!usable(token)) return null
  const session = await participantSessionRepository.findByTokenHash(hashToken(token))
  if (!session) return null
  if (session.expiresAt <= nowIso()) {
    await participantSessionRepository.delete(session.id)
    return null
  }
  const account = await findParticipantAccount(session.accountId)
  if (!account) {
    await participantSessionRepository.delete(session.id)
    return null
  }
  return { account, session: toPublicSession(session) }
}

/** Ends one session (sign out). Unknown tokens are ignored. */
export async function revokeParticipantSession(token: unknown): Promise<boolean> {
  if (!usable(token)) return false
  const session = await participantSessionRepository.findByTokenHash(hashToken(token))
  return session ? participantSessionRepository.delete(session.id) : false
}

/** Ends every session of an account (e.g. after a future password change). */
export async function revokeParticipantSessions(accountId: string): Promise<number> {
  return participantSessionRepository.deleteByAccountId(accountId)
}
