import { randomUUID } from 'node:crypto'

/**
 * TEMPORARY development-only organizer session storage (in memory).
 *
 * NOT persistent: a server restart signs every organizer out, and sessions
 * are not shared between server instances. Only the SHA-256 hash of each
 * session token is kept. Replace with a database (or Redis) repository
 * implementing SessionRepository (see ../contracts.js).
 */

const byId = new Map()
const idByTokenHash = new Map()

const copy = (record) => (record ? { ...record } : null)

function remove(record) {
  byId.delete(record.id)
  idByTokenHash.delete(record.tokenHash)
}

/** @type {import('../contracts.js').SessionRepository} */
export const sessionRepository = {
  async create({ organizerId, tokenHash, expiresAt }) {
    const record = { id: randomUUID(), organizerId, tokenHash, createdAt: new Date().toISOString(), expiresAt }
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

  async deleteByOrganizerId(organizerId) {
    let removed = 0
    for (const record of [...byId.values()]) {
      if (record.organizerId === organizerId) {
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
