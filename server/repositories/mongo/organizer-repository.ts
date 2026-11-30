import { randomUUID } from 'node:crypto'
import type { OrganizerRecord, OrganizerRepository } from '../contracts.ts'
import { UniqueConstraintError } from '../errors.ts'
import { duplicateKeyField } from '../../utils/mongodb.ts'
import { collection, iso } from './schema.ts'
import type { OrganizerDocument } from './schema.ts'

/**
 * Organizer accounts in the `organizers` collection. The unique index on
 * `email` rejects duplicates even when two sign-ups race.
 */

const toRecord = ({ _id, createdAt, updatedAt, ...fields }: OrganizerDocument): OrganizerRecord =>
  ({ id: _id, ...fields, createdAt: iso(createdAt), updatedAt: iso(updatedAt) })

const organizers = () => collection('organizers')

export const mongoOrganizerRepository: OrganizerRepository = {
  async create({ fullName, email, passwordHash }) {
    const now = new Date()
    const document: OrganizerDocument = {
      _id: randomUUID(), fullName, email, passwordHash, role: 'organizer', status: 'active', createdAt: now, updatedAt: now
    }
    try {
      await (await organizers()).insertOne(document)
    } catch (error) {
      if (duplicateKeyField(error)) throw new UniqueConstraintError('email')
      throw error
    }
    return toRecord(document)
  },

  async findById(id) {
    const document = await (await organizers()).findOne({ _id: id })
    return document ? toRecord(document) : null
  },

  async findByEmail(email) {
    const document = await (await organizers()).findOne({ email })
    return document ? toRecord(document) : null
  }
}
