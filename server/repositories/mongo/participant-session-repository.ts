import { randomUUID } from 'node:crypto'
import type { ParticipantSessionRecord, ParticipantSessionRepository } from '../contracts.ts'
import { collection, iso } from './schema.ts'
import type { ParticipantSessionDocument } from './schema.ts'

/**
 * Participant sessions in `participant_sessions`, one per sign-in, belonging
 * to a participant account. Only token hashes are stored; a TTL index
 * removes expired sessions.
 */

const toRecord = ({ _id, createdAt, expiresAt, ...fields }: ParticipantSessionDocument): ParticipantSessionRecord =>
  ({ id: _id, ...fields, createdAt: iso(createdAt), expiresAt: iso(expiresAt) })

const sessions = () => collection('participantSessions')

export const mongoParticipantSessionRepository: ParticipantSessionRepository = {
  async create({ accountId, tokenHash, expiresAt, persistent }) {
    const document: ParticipantSessionDocument = {
      _id: randomUUID(),
      accountId,
      tokenHash,
      persistent: Boolean(persistent),
      createdAt: new Date(),
      expiresAt: new Date(expiresAt)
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

  async deleteByAccountId(accountId) {
    return (await (await sessions()).deleteMany({ accountId })).deletedCount
  },

  async deleteExpired(nowIso) {
    return (await (await sessions()).deleteMany({ expiresAt: { $lte: new Date(nowIso) } })).deletedCount
  }
}
