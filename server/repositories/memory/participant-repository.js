import { randomUUID } from 'node:crypto'
import { UniqueConstraintError } from '../errors.js'

/**
 * TEMPORARY development-only participant storage (in memory).
 *
 * NOT persistent: participants (and their wishlists) disappear when the
 * server restarts. Every participant belongs to exactly one event. Two
 * uniqueness rules mirror future database indexes:
 *   - UNIQUE (event_id, email): the same person may join several events;
 *   - UNIQUE (access_code_hash): personal access codes are unique overall.
 * Replace with a database repository implementing ParticipantRepository
 * (../contracts.js).
 */

const byId = new Map()
const idByAccessCodeHash = new Map()

const copy = (record) => (record ? { ...record } : null)

function emailTaken(eventId, email, exceptId) {
  for (const record of byId.values()) {
    if (record.eventId === eventId && record.email === email && record.id !== exceptId) return true
  }
  return false
}

function remove(record) {
  byId.delete(record.id)
  idByAccessCodeHash.delete(record.accessCodeHash)
}

/** @type {import('../contracts.js').ParticipantRepository} */
export const participantRepository = {
  async create(data) {
    if (emailTaken(data.eventId, data.email)) throw new UniqueConstraintError('email')
    if (idByAccessCodeHash.has(data.accessCodeHash)) throw new UniqueConstraintError('accessCode')
    const now = new Date().toISOString()
    const record = { ...data, id: randomUUID(), createdAt: now, updatedAt: now }
    byId.set(record.id, record)
    idByAccessCodeHash.set(record.accessCodeHash, record.id)
    return copy(record)
  },

  async findById(id) {
    return copy(byId.get(id))
  },

  async findByEventAndEmail(eventId, email) {
    for (const record of byId.values()) {
      if (record.eventId === eventId && record.email === email) return copy(record)
    }
    return null
  },

  async findByAccessCodeHash(accessCodeHash) {
    const id = idByAccessCodeHash.get(accessCodeHash)
    return id ? copy(byId.get(id)) : null
  },

  async findByEventId(eventId) {
    return [...byId.values()]
      .filter((record) => record.eventId === eventId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(copy)
  },

  async countByEventId(eventId) {
    let count = 0
    for (const record of byId.values()) if (record.eventId === eventId) count++
    return count
  },

  async update(id, changes) {
    const existing = byId.get(id)
    if (!existing) return null
    if (changes.email !== undefined && emailTaken(existing.eventId, changes.email, id)) {
      throw new UniqueConstraintError('email')
    }
    // id, eventId and the access code can never be changed through an update.
    const updated = {
      ...existing,
      ...changes,
      id,
      eventId: existing.eventId,
      accessCodeHash: existing.accessCodeHash,
      updatedAt: new Date().toISOString()
    }
    byId.set(id, updated)
    return copy(updated)
  },

  async delete(id) {
    const record = byId.get(id)
    if (!record) return false
    remove(record)
    return true
  },

  async deleteByEventId(eventId) {
    let removed = 0
    for (const record of [...byId.values()]) {
      if (record.eventId === eventId) {
        remove(record)
        removed++
      }
    }
    return removed
  }
}
