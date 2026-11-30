import { randomUUID } from 'node:crypto'
import type { ParticipantAccountRecord, ParticipantAccountRepository } from '../contracts.ts'
import { UniqueConstraintError } from '../errors.ts'
import { duplicateKeyField } from '../../utils/mongodb.ts'
import { collection, iso } from './schema.ts'
import type { ParticipantDocument } from './schema.ts'

/**
 * Participant accounts in the `participants` collection (one per person).
 * What they share in each gift exchange lives in `event_participants`.
 * The unique index on `email` rejects duplicate registrations.
 */

const toRecord = ({ _id, createdAt, updatedAt, ...fields }: ParticipantDocument): ParticipantAccountRecord =>
  ({ id: _id, ...fields, createdAt: iso(createdAt), updatedAt: iso(updatedAt) })

const participants = () => collection('participants')

export const mongoParticipantAccountRepository: ParticipantAccountRepository = {
  async create({ fullName, email, passwordHash }) {
    const now = new Date()
    const document: ParticipantDocument = {
      _id: randomUUID(), fullName, email, passwordHash, status: 'active', createdAt: now, updatedAt: now
    }
    try {
      await (await participants()).insertOne(document)
    } catch (error) {
      if (duplicateKeyField(error)) throw new UniqueConstraintError('email')
      throw error
    }
    return toRecord(document)
  },

  async findById(id) {
    const document = await (await participants()).findOne({ _id: id })
    return document ? toRecord(document) : null
  },

  async findByEmail(email) {
    const document = await (await participants()).findOne({ email })
    return document ? toRecord(document) : null
  },

  async update(id, { fullName }) {
    const set: Partial<ParticipantDocument> = { updatedAt: new Date() }
    if (fullName !== undefined) set.fullName = fullName
    const document = await (await participants()).findOneAndUpdate({ _id: id }, { $set: set }, { returnDocument: 'after' })
    return document ? toRecord(document) : null
  }
}
