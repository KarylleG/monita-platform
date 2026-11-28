import { randomUUID } from 'node:crypto'
import type { ParticipantSessionRecord, ParticipantSessionRepository } from '../contracts.ts'

/**
 * TEMPORARY development-only participant session storage (in memory).
 *
 * NOT persistent: a server restart signs every participant out. Sessions
 * belong to a participant ACCOUNT (not to one event registration), so one
 * sign-in covers all of that person's gift exchanges. Only the SHA-256 hash
 * of each session token is kept. Replace with a database (or Redis)
 * repository implementing ParticipantSessionRepository (see ../contracts.ts).
 */

const byId = new Map<string, ParticipantSessionRecord>()
const idByTokenHash = new Map<string, string>()

const copy = (record: ParticipantSessionRecord | undefined): ParticipantSessionRecord | null =>
  (record ? { ...record } : null)

function remove(record: ParticipantSessionRecord): void {
  byId.delete(record.id)
  idByTokenHash.delete(record.tokenHash)
}

export const participantSessionRepository: ParticipantSessionRepository = {
  async create({ accountId, tokenHash, expiresAt, persistent }) {
    const record: ParticipantSessionRecord = {
      id: randomUUID(),
      accountId,
      tokenHash,
      persistent: Boolean(persistent),
      createdAt: new Date().toISOString(),
      expiresAt
    }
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

  async deleteByAccountId(accountId) {
    let removed = 0
    for (const record of [...byId.values()]) {
      if (record.accountId === accountId) {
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
