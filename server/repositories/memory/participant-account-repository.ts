import { randomUUID } from 'node:crypto'
import type { ParticipantAccountRecord, ParticipantAccountRepository } from '../contracts.ts'
import { UniqueConstraintError } from '../errors.ts'

/**
 * TEMPORARY development-only participant account storage (in memory).
 *
 * NOT persistent: every participant account disappears when the server
 * restarts, and accounts are not shared between server instances.
 *
 * A participant account is global (one per person): it holds only the
 * identity and sign-in details. What a participant does in each gift
 * exchange (wishlist, preferences, assignment) lives in separate per-event
 * registrations (participant-repository.ts), linked by `accountId`.
 * Participant accounts are separate from organizer accounts.
 *
 * Replace with a database repository implementing ParticipantAccountRepository
 * (see ../contracts.ts); the email check mirrors a UNIQUE index on
 * participant_accounts.email.
 */

const byId = new Map<string, ParticipantAccountRecord>()
const idByEmail = new Map<string, string>()

const copy = (record: ParticipantAccountRecord | undefined): ParticipantAccountRecord | null =>
  (record ? { ...record } : null)

export const participantAccountRepository: ParticipantAccountRepository = {
  async create({ fullName, email, passwordHash }) {
    if (idByEmail.has(email)) throw new UniqueConstraintError('email')
    const now = new Date().toISOString()
    const record: ParticipantAccountRecord = {
      id: randomUUID(), fullName, email, passwordHash, status: 'active', createdAt: now, updatedAt: now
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
  },

  async update(id, { fullName }) {
    const existing = byId.get(id)
    if (!existing) return null
    const updated: ParticipantAccountRecord = { ...existing, updatedAt: new Date().toISOString() }
    if (fullName !== undefined) updated.fullName = fullName
    byId.set(id, updated)
    return { ...updated }
  }
}
