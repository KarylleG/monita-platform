import { randomUUID } from 'node:crypto'
import type { OrganizerRecord, OrganizerRepository } from '../contracts.ts'
import { UniqueConstraintError } from '../errors.ts'

/**
 * TEMPORARY development-only organizer storage (in memory).
 *
 * NOT persistent: every organizer account disappears when the server
 * restarts, and accounts are not shared between server instances.
 * Replace with a database repository implementing OrganizerRepository
 * (see ../contracts.ts); the email check mirrors a UNIQUE index on
 * organizers.email.
 */

const byId = new Map<string, OrganizerRecord>()
const idByEmail = new Map<string, string>()

const copy = (record: OrganizerRecord | undefined): OrganizerRecord | null => (record ? { ...record } : null)

export const organizerRepository: OrganizerRepository = {
  async create({ fullName, email, passwordHash }) {
    if (idByEmail.has(email)) throw new UniqueConstraintError('email')
    const now = new Date().toISOString()
    const record: OrganizerRecord = {
      id: randomUUID(), fullName, email, passwordHash, role: 'organizer', status: 'active', createdAt: now, updatedAt: now
    }
    byId.set(record.id, record)
    idByEmail.set(email, record.id)
    return { ...record }
  },

  async findById(id) {
    return copy(byId.get(id))
  },

  async findByEmail(email) {
    const id = idByEmail.get(email)
    return id ? copy(byId.get(id)) : null
  }
}
