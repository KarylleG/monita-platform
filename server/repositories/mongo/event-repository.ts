import { randomUUID } from 'node:crypto'
import { EVENT_DETAIL_FIELDS } from '../contracts.ts'
import type { EventRecord, EventRepository } from '../contracts.ts'
import { UniqueConstraintError } from '../errors.ts'
import { duplicateKeyField } from '../../utils/mongodb.ts'
import { collection, iso } from './schema.ts'
import type { EventDocument } from './schema.ts'

/**
 * Gift exchange events in `events`. `organizerId` is the owner; the unique
 * index on `joinCode` guarantees no two events share an access code.
 */

const toRecord = ({ _id, createdAt, updatedAt, ...fields }: EventDocument): EventRecord =>
  ({ id: _id, ...fields, createdAt: iso(createdAt), updatedAt: iso(updatedAt) })

const events = () => collection('events')

export const mongoEventRepository: EventRepository = {
  async create(data) {
    const now = new Date()
    const document: EventDocument = {
      _id: randomUUID(),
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
    try {
      await (await events()).insertOne(document)
    } catch (error) {
      if (duplicateKeyField(error)) throw new UniqueConstraintError('joinCode')
      throw error
    }
    return toRecord(document)
  },

  async findById(id) {
    const document = await (await events()).findOne({ _id: id })
    return document ? toRecord(document) : null
  },

  async findByJoinCode(joinCode) {
    const document = await (await events()).findOne({ joinCode })
    return document ? toRecord(document) : null
  },

  async findByOrganizerId(organizerId) {
    const documents = await (await events()).find({ organizerId }).sort({ createdAt: -1 }).toArray()
    return documents.map(toRecord)
  },

  /** Only organizer-editable fields can change; id, owner and access code are fixed. */
  async update(id, changes) {
    const set: Partial<EventDocument> = { updatedAt: new Date() }
    for (const field of EVENT_DETAIL_FIELDS) {
      const value = changes[field]
      if (value !== undefined) Object.assign(set, { [field]: value })
    }
    const document = await (await events()).findOneAndUpdate({ _id: id }, { $set: set }, { returnDocument: 'after' })
    return document ? toRecord(document) : null
  },

  async delete(id) {
    return (await (await events()).deleteOne({ _id: id })).deletedCount === 1
  }
}
