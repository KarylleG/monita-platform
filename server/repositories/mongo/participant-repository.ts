import { randomUUID } from 'node:crypto'
import type { ParticipantRecord, ParticipantRepository } from '../contracts.ts'
import { UniqueConstraintError } from '../errors.ts'
import { duplicateKeyField } from '../../utils/mongodb.ts'
import { collection, iso } from './schema.ts'
import type { EventParticipantDocument } from './schema.ts'

/**
 * Event registrations in `event_participants`: one participant account in
 * one event, with that event's wishlist, dislikes and notes. The unique
 * (eventId, accountId) index means an account can join each event once, even
 * when two join requests race.
 */

const toRecord = ({ _id, joinedAt, updatedAt, ...fields }: EventParticipantDocument): ParticipantRecord =>
  ({ id: _id, ...fields, createdAt: iso(joinedAt), updatedAt: iso(updatedAt) })

const registrations = () => collection('eventParticipants')

export const mongoParticipantRepository: ParticipantRepository = {
  async create(data) {
    const now = new Date()
    const document: EventParticipantDocument = {
      _id: randomUUID(),
      eventId: data.eventId,
      accountId: data.accountId,
      fullName: data.fullName,
      email: data.email,
      wishlist: data.wishlist,
      dislikes: data.dislikes,
      notes: data.notes,
      joinedAt: now,
      updatedAt: now
    }
    try {
      await (await registrations()).insertOne(document)
    } catch (error) {
      if (duplicateKeyField(error)) throw new UniqueConstraintError('accountId')
      throw error
    }
    return toRecord(document)
  },

  async findById(id) {
    const document = await (await registrations()).findOne({ _id: id })
    return document ? toRecord(document) : null
  },

  async findByEventAndAccount(eventId, accountId) {
    const document = await (await registrations()).findOne({ eventId, accountId })
    return document ? toRecord(document) : null
  },

  async findByAccountId(accountId) {
    const documents = await (await registrations()).find({ accountId }).sort({ joinedAt: -1 }).toArray()
    return documents.map(toRecord)
  },

  async findByEventId(eventId) {
    const documents = await (await registrations()).find({ eventId }).sort({ joinedAt: 1 }).toArray()
    return documents.map(toRecord)
  },

  async countByEventId(eventId) {
    return (await registrations()).countDocuments({ eventId })
  },

  /** Changes the per-event preferences only; the event and account links never move. */
  async update(id, changes) {
    const set: Partial<EventParticipantDocument> = { updatedAt: new Date() }
    for (const field of ['wishlist', 'dislikes', 'notes'] as const) {
      const value = changes[field]
      if (value !== undefined) set[field] = value
    }
    const document = await (await registrations()).findOneAndUpdate({ _id: id }, { $set: set }, { returnDocument: 'after' })
    return document ? toRecord(document) : null
  },

  async renameAccount(accountId, fullName) {
    const result = await (await registrations()).updateMany(
      { accountId, fullName: { $ne: fullName } },
      { $set: { fullName, updatedAt: new Date() } }
    )
    return result.modifiedCount
  },

  async delete(id) {
    return (await (await registrations()).deleteOne({ _id: id })).deletedCount === 1
  },

  async deleteByEventId(eventId) {
    return (await (await registrations()).deleteMany({ eventId })).deletedCount
  }
}
