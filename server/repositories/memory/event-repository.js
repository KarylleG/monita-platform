import { randomUUID } from 'node:crypto'
import { UniqueConstraintError } from '../errors.js'

/**
 * TEMPORARY development-only gift exchange event storage (in memory).
 *
 * NOT persistent: events and their ownership links disappear when the
 * server restarts. Replace with a database repository implementing
 * EventRepository (see ../contracts.js); `organizerId` becomes a foreign
 * key to organizers.id and `joinCode` a UNIQUE column.
 */

const byId = new Map()
const idByJoinCode = new Map()

const copy = (record) => (record ? { ...record } : null)

/** @type {import('../contracts.js').EventRepository} */
export const eventRepository = {
  async create(data) {
    if (idByJoinCode.has(data.joinCode)) throw new UniqueConstraintError('joinCode')
    const now = new Date().toISOString()
    const record = {
      id: randomUUID(),
      organizerId: data.organizerId,
      name: data.name,
      description: data.description ?? '',
      exchangeDate: data.exchangeDate ?? '',
      joinCode: data.joinCode,
      createdAt: now,
      updatedAt: now
    }
    byId.set(record.id, record)
    idByJoinCode.set(record.joinCode, record.id)
    return copy(record)
  },

  async findById(id) {
    return copy(byId.get(id))
  },

  async findByJoinCode(joinCode) {
    const id = idByJoinCode.get(joinCode)
    return id ? copy(byId.get(id)) : null
  },

  async findByOrganizerId(organizerId) {
    return [...byId.values()]
      .filter((record) => record.organizerId === organizerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(copy)
  },

  /** Only display fields can change; id, owner and access code are fixed. */
  async update(id, changes) {
    const existing = byId.get(id)
    if (!existing) return null
    const updated = { ...existing, updatedAt: new Date().toISOString() }
    for (const field of ['name', 'description', 'exchangeDate']) {
      if (changes[field] !== undefined) updated[field] = changes[field]
    }
    byId.set(id, updated)
    return copy(updated)
  },

  async delete(id) {
    const record = byId.get(id)
    if (!record) return false
    byId.delete(id)
    idByJoinCode.delete(record.joinCode)
    return true
  }
}
