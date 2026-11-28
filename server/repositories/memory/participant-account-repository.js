import { randomUUID } from 'node:crypto'
import { UniqueConstraintError } from '../errors.js'

/**
 * TEMPORARY development-only participant account storage (in memory).
 *
 * NOT persistent: every participant account disappears when the server
 * restarts, and accounts are not shared between server instances.
 *
 * A participant account is global (one per person): it holds only the
 * identity and sign-in details. What a participant does in each gift
 * exchange (wishlist, preferences, assignment) lives in separate per-event
 * registrations (participant-repository.js), linked by `accountId`.
 * Participant accounts are separate from organizer accounts.
 *
 * Replace with a database repository implementing ParticipantAccountRepository
 * (see ../contracts.js); the email check mirrors a UNIQUE index on
 * participant_accounts.email.
 */

const byId = new Map()
const idByEmail = new Map()

const copy = (record) => (record ? { ...record } : null)

/** @type {import('../contracts.js').ParticipantAccountRepository} */
export const participantAccountRepository = {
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
