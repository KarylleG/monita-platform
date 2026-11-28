import { randomUUID } from 'node:crypto'
import type { SessionRecord, SessionRepository } from '../contracts.ts'

/**
 * TEMPORARY development-only organizer session storage (in memory).
 *
 * NOT persistent: a server restart signs every organizer out, and sessions
 * are not shared between server instances. Only the SHA-256 hash of each
 * session token is kept. Replace with a database (or Redis) repository
 * implementing SessionRepository (see ../contracts.ts).
 */

const byId = new Map<string, SessionRecord>()
const idByTokenHash = new Map<string, string>()

const copy = (record: SessionRecord | undefined): SessionRecord | null => (record ? { ...record } : null)

function remove(record: SessionRecord): void {
  byId.delete(record.id)
  idByTokenHash.delete(record.tokenHash)
}

export const sessionRepository: SessionRepository = {
  async create({ organizerId, tokenHash, expiresAt }) {
    const record: SessionRecord = { id: randomUUID(), organizerId, tokenHash, createdAt: new Date().toISOString(), expiresAt }
    byId.set(record.id, record)
    idByTokenHash.set(tokenHash, record.id)
    return { ...record }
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
