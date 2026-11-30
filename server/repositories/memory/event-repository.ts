import { randomUUID } from 'node:crypto'
import { EVENT_DETAIL_FIELDS } from '../contracts.ts'
import type { EventRecord, EventRepository } from '../contracts.ts'
import { UniqueConstraintError } from '../errors.ts'

/**
 * TEMPORARY development-only gift exchange event storage (in memory).
 *
 * NOT persistent: events and their ownership links disappear when the
 * server restarts. Replace with a database repository implementing
 * EventRepository (see ../contracts.ts); `organizerId` becomes a foreign
 * key to organizers.id and `joinCode` a UNIQUE column.
 */

const byId = new Map<string, EventRecord>()
const idByJoinCode = new Map<string, string>()

const copy = (record: EventRecord | undefined): EventRecord | null => (record ? { ...record } : null)

export const eventRepository: EventRepository = {
  async create(data) {
    if (idByJoinCode.has(data.joinCode)) throw new UniqueConstraintError('joinCode')
    const now = new Date().toISOString()
    const record: EventRecord = {
      id: randomUUID(),
      organizerId: data.organizerId,
      name: data.name,
      description: data.description ?? '',
      exchangeDate: data.exchangeDate ?? '',
      giftBudget: data.giftBudget ?? '',
      registrationDeadline: data.registrationDeadline ?? '',
      registrationStatus: data.registrationStatus ?? 'open',
      joinCode: data.joinCode,
      createdAt: now,
      updatedAt: now
    }
    byId.set(record.id, record)
    idByJoinCode.set(record.joinCode, record.id)
    return { ...record }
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
      .map((record) => ({ ...record }))
  },

  /** Only organizer-editable fields can change; id, owner and access code are fixed. */
  async update(id, changes) {
    const existing = byId.get(id)
    if (!existing) return null
    const updated: EventRecord = { ...existing, updatedAt: new Date().toISOString() }
    for (const field of EVENT_DETAIL_FIELDS) {
      const value = changes[field]
      if (value !== undefined) Object.assign(updated, { [field]: value })
    }
    byId.set(id, updated)
    return { ...updated }
  },

  async delete(id) {
    const record = byId.get(id)
    if (!record) return false
    byId.delete(id)
    idByJoinCode.delete(record.joinCode)
    return true
  }
}
