import { randomUUID } from 'node:crypto'
import { UniqueConstraintError } from '../errors.js'

/**
 * TEMPORARY development-only storage for event REGISTRATIONS (in memory).
 *
 * NOT persistent: registrations (and their wishlists) disappear when the
 * server restarts.
 *
 * A registration links one participant account to one event and holds
 * everything that is specific to that event: the name and email shown to
 * the organizer (copied from the account when joining), the wishlist,
 * dislikes and notes. The draw refers to registrations, so assignments are
 * per event too. One account can have many registrations, but only one per
 * event, which mirrors a UNIQUE (event_id, account_id) index.
 *
 * Replace with a database repository implementing ParticipantRepository
 * (../contracts.js).
 */

const byId = new Map()

const copy = (record) => (record ? { ...record } : null)

function alreadyJoined(eventId, accountId) {
  for (const record of byId.values()) {
    if (record.eventId === eventId && record.accountId === accountId) return true
  }
  return false
}

/** @type {import('../contracts.js').ParticipantRepository} */
export const participantRepository = {
  async create(data) {
    if (alreadyJoined(data.eventId, data.accountId)) throw new UniqueConstraintError('accountId')
    const now = new Date().toISOString()
    const record = { ...data, id: randomUUID(), createdAt: now, updatedAt: now }
    byId.set(record.id, record)
    return copy(record)
  },

  async findById(id) {
    return copy(byId.get(id))
  },

  async findByEventAndAccount(eventId, accountId) {
    for (const record of byId.values()) {
      if (record.eventId === eventId && record.accountId === accountId) return copy(record)
    }
    return null
  },

  async findByAccountId(accountId) {
    return [...byId.values()]
      .filter((record) => record.accountId === accountId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(copy)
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
    // id, event and account links can never be changed through an update.
    const updated = {
      ...existing,
      ...changes,
      id,
      eventId: existing.eventId,
      accountId: existing.accountId,
      updatedAt: new Date().toISOString()
    }
    byId.set(id, updated)
    return copy(updated)
  },

  async delete(id) {
    return byId.delete(id)
  },

  async deleteByEventId(eventId) {
    let removed = 0
    for (const [id, record] of byId) {
      if (record.eventId === eventId) {
        byId.delete(id)
        removed++
      }
    }
    return removed
  }
}
