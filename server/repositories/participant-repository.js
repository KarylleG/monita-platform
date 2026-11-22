import { randomUUID } from 'node:crypto'

/**
 * In-memory participant repository (Part 1 only).
 *
 * The public surface is fully asynchronous and returns plain copies, so it can
 * be replaced by a relational-database implementation in Part 2 without
 * changing any service code. The email uniqueness check mirrors a UNIQUE
 * constraint on a `participants.email` column.
 *
 * Record shape:
 *   { id, fullName, email, wishlist, dislikes, notes, tokenHash, createdAt, updatedAt }
 */

export class UniqueConstraintError extends Error {
  constructor(field) {
    super(`Unique constraint violated on ${field}`)
    this.name = 'UniqueConstraintError'
    this.field = field
  }
}

const byId = new Map()

const copy = (record) => (record ? { ...record } : null)

function emailTaken(email, exceptId) {
  for (const record of byId.values()) {
    if (record.email === email && record.id !== exceptId) return true
  }
  return false
}

export const participantRepository = {
  async create(data) {
    if (emailTaken(data.email)) throw new UniqueConstraintError('email')
    const now = new Date().toISOString()
    const record = { ...data, id: randomUUID(), createdAt: now, updatedAt: now }
    byId.set(record.id, record)
    return copy(record)
  },

  async findById(id) {
    return copy(byId.get(id))
  },

  async findByEmail(email) {
    for (const record of byId.values()) {
      if (record.email === email) return copy(record)
    }
    return null
  },

  async findByTokenHash(tokenHash) {
    for (const record of byId.values()) {
      if (record.tokenHash === tokenHash) return copy(record)
    }
    return null
  },

  async findAll() {
    return [...byId.values()]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(copy)
  },

  async count() {
    return byId.size
  },

  async update(id, changes) {
    const existing = byId.get(id)
    if (!existing) return null
    if (changes.email !== undefined && emailTaken(changes.email, id)) {
      throw new UniqueConstraintError('email')
    }
    const updated = { ...existing, ...changes, id, updatedAt: new Date().toISOString() }
    byId.set(id, updated)
    return copy(updated)
  },

  async delete(id) {
    return byId.delete(id)
  }
}
