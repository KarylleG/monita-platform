import { participantRepository, participantSessionRepository } from '../repositories/index.js'
import { generateAccessToken, hashToken } from '../utils/tokens.js'

/**
 * Participant sessions.
 *
 * After registering, or after signing in with their email and personal
 * access code, a participant receives a random 256-bit session token. The
 * browser sends it as `Authorization: Bearer <token>` on participant
 * requests, exactly like the old access key, so the dashboard, editing and
 * reveal flows did not have to change.
 *
 * The memorable personal access code itself is never accepted as a bearer
 * token: it is short enough to guess, so it only works together with the
 * participant's email on the rate-limited sign-in endpoint.
 *
 * Only token hashes are stored. Sessions expire after SESSION_TTL_DAYS and
 * can be revoked (sign out, withdrawal).
 */
export const SESSION_TTL_DAYS = 30
const MAX_TOKEN_LENGTH = 128

const nowIso = () => new Date().toISOString()
const usable = (token) => typeof token === 'string' && token.length > 0 && token.length <= MAX_TOKEN_LENGTH

/** Starts a session and returns the plain token (shown to the client once). */
export async function createParticipantSession(participantId) {
  await participantSessionRepository.deleteExpired(nowIso()) // opportunistic clean-up
  const token = generateAccessToken()
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString()
  await participantSessionRepository.create({ participantId, tokenHash: hashToken(token), expiresAt })
  return { token, expiresAt }
}

/**
 * Resolves a bearer token to the full participant record, or null for
 * unknown, expired or orphaned sessions (deleted on the way).
 */
export async function resolveParticipantSession(token) {
  if (!usable(token)) return null
  const session = await participantSessionRepository.findByTokenHash(hashToken(token))
  if (!session) return null
  if (session.expiresAt <= nowIso()) {
    await participantSessionRepository.delete(session.id)
    return null
  }
  const participant = await participantRepository.findById(session.participantId)
  if (!participant) {
    await participantSessionRepository.delete(session.id)
    return null
  }
  return participant
}

/** Ends one session (sign out). Unknown tokens are ignored. */
export async function revokeParticipantSession(token) {
  if (!usable(token)) return false
  const session = await participantSessionRepository.findByTokenHash(hashToken(token))
  return session ? participantSessionRepository.delete(session.id) : false
}

/** Ends every session of a participant (e.g. when they withdraw). */
export async function revokeParticipantSessions(participantId) {
  return participantSessionRepository.deleteByParticipantId(participantId)
}
