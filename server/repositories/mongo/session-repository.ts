import { randomUUID } from 'node:crypto'
import type { SessionRecord, SessionRepository } from '../contracts.ts'
import { collection, iso } from './schema.ts'
import type { OrganizerSessionDocument } from './schema.ts'

/**
 * Organizer sessions in `organizer_sessions`. Only the SHA-256 hash of each
 * cookie token is stored. A TTL index removes sessions after `expiresAt`;
 * the service also rejects them from the exact moment of expiry.
 */

const toRecord = ({ _id, createdAt, expiresAt, ...fields }: OrganizerSessionDocument): SessionRecord =>
  ({ id: _id, ...fields, createdAt: iso(createdAt), expiresAt: iso(expiresAt) })

const sessions = () => collection('organizerSessions')

export const mongoSessionRepository: SessionRepository = {
  async create({ organizerId, tokenHash, expiresAt }) {
    const document: OrganizerSessionDocument = {
      _id: randomUUID(), organizerId, tokenHash, createdAt: new Date(), expiresAt: new Date(expiresAt)
    }
    await (await sessions()).insertOne(document)
    return toRecord(document)
  },

  async findByTokenHash(tokenHash) {
    const document = await (await sessions()).findOne({ tokenHash })
    return document ? toRecord(document) : null
  },

  async delete(id) {
    return (await (await sessions()).deleteOne({ _id: id })).deletedCount === 1
  },

  async deleteByOrganizerId(organizerId) {
    return (await (await sessions()).deleteMany({ organizerId })).deletedCount
  },

  async deleteExpired(nowIso) {
    return (await (await sessions()).deleteMany({ expiresAt: { $lte: new Date(nowIso) } })).deletedCount
  }
}
