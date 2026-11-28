import { randomUUID } from 'node:crypto'
import { UniqueConstraintError } from '../errors.js'

/**
 * TEMPORARY development-only organizer storage (in memory).
 *
 * NOT persistent: every organizer account disappears when the server
 * restarts, and accounts are not shared between server instances.
 * Replace with a database repository implementing OrganizerRepository
 * (see ../contracts.js); the email check mirrors a UNIQUE index on
 * organizers.email.
 */

const byId = new Map()
const idByEmail = new Map()

const copy = (record) => (record ? { ...record } : null)

/** @type {import('../contracts.js').OrganizerRepository} */
export const organizerRepository = {
  async create({ fullName, email, passwordHash }) {
    if (idByEmail.has(email)) throw new UniqueConstraintError('email')
    const now = new Date().toISOString()
    const record = { id: randomUUID(), fullName, email, passwordHash, createdAt: now, updatedAt: now }
    byId.set(record.id, record)
    idByEmail.set(email, record.id)
    return copy(record)
  },

  async findById(id) {
    return copy(byId.get(id))
  },

  async findByEmail(email) {
    const id = idByEmail.get(email)
    return id ? copy(byId.get(id)) : null
  }
}
