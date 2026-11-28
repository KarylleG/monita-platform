import { randomUUID } from 'node:crypto'

/**
 * TEMPORARY development-only participant session storage (in memory).
 *
 * NOT persistent: a server restart signs every participant out (they can
 * sign in again with their email and personal access code, as long as their
 * registration still exists, which today is also in memory). Only the
 * SHA-256 hash of each session token is kept. Replace with a database (or
 * Redis) repository implementing ParticipantSessionRepository
 * (see ../contracts.js).
 */

const byId = new Map()
const idByTokenHash = new Map()

const copy = (record) => (record ? { ...record } : null)

function remove(record) {
  byId.delete(record.id)
  idByTokenHash.delete(record.tokenHash)
}

/** @type {import('../contracts.js').ParticipantSessionRepository} */
export const participantSessionRepository = {
  async create({ participantId, tokenHash, expiresAt }) {
    const record = { id: randomUUID(), participantId, tokenHash, createdAt: new Date().toISOString(), expiresAt }
    byId.set(record.id, record)
    idByTokenHash.set(tokenHash, record.id)
    return copy(record)
  },

  async findByTokenHash(tokenHash) {
    const id = idByTokenHash.get(tokenHash)
    return id ? copy(byId.get(id)) : null
  },

  async delete(id) {
    const record = byId.get(id)
    if (!record) return false
    remove(record)
    return true
  },

  async deleteByParticipantId(participantId) {
    let removed = 0
    for (const record of [...byId.values()]) {
      if (record.participantId === participantId) {
        remove(record)
        removed++
      }
    }
    return removed
  },

  async deleteExpired(nowIso) {
    let removed = 0
    for (const record of [...byId.values()]) {
      if (record.expiresAt <= nowIso) {
        remove(record)
        removed++
      }
    }
    return removed
  }
}
