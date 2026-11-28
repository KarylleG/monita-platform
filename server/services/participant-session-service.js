import { participantSessionRepository } from '../repositories/index.js'
import { generateAccessToken, hashToken } from '../utils/tokens.js'
import { findParticipantAccount } from './participant-account-service.js'

/**
 * Participant sessions, one per sign-in, belonging to a participant ACCOUNT.
 *
 * Works like organizer sessions (session-service.js) but is completely
 * separate: its own storage, its own cookie (utils/participant-session-cookie.js)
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

const nowIso = () => new Date().toISOString()
const usable = (token) => typeof token === 'string' && token.length > 0 && token.length <= MAX_TOKEN_LENGTH
const toPublicSession = ({ createdAt, expiresAt, persistent }) => ({ createdAt, expiresAt, persistent })

/** Starts a session for an account and returns the plain token for the cookie. */
export async function createParticipantSession(accountId, { persistent = false } = {}) {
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
export async function resolveParticipantSession(token) {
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
export async function revokeParticipantSession(token) {
  if (!usable(token)) return false
  const session = await participantSessionRepository.findByTokenHash(hashToken(token))
  return session ? participantSessionRepository.delete(session.id) : false
}

/** Ends every session of an account (e.g. after a future password change). */
export async function revokeParticipantSessions(accountId) {
  return participantSessionRepository.deleteByAccountId(accountId)
}
