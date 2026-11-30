import { randomUUID } from 'node:crypto'
import type { ClientSession } from 'mongodb'
import type { AssignmentIds, AssignmentRepository } from '../contracts.ts'
import { DrawAlreadyFinalizedError } from '../errors.ts'
import { duplicateKeyField, isTransactionUnsupported, withTransaction } from '../../utils/mongodb.ts'
import { collection, iso } from './schema.ts'
import type { AssignmentDocument, DrawDocument } from './schema.ts'

/**
 * The secret draw: one `draws` document per event (its `_id` is the event
 * id, so a second draw for the same event is impossible) plus one
 * `assignments` document per giver.
 *
 * Saving and clearing a draw run in a MongoDB transaction, so a draw is
 * either stored completely or not at all. Transactions need a replica set
 * (every MongoDB Atlas cluster is one). On a standalone server the adapter
 * falls back to: insert the draw document first (it acts as the lock), then
 * the assignments, and roll back the draw document if that fails. Readers
 * only trust assignments whose draw document exists, so a half-written draw
 * is never visible, and the unique (eventId, giverId) and (eventId,
 * receiverId) indexes make duplicate givers or receivers impossible either way.
 */

const draws = () => collection('draws')
const assignments = () => collection('assignments')

const toIds = ({ giverId, receiverId }: AssignmentDocument): AssignmentIds => ({ giverId, receiverId })

function buildDocuments(eventId: string, pairs: AssignmentIds[], at: Date): AssignmentDocument[] {
  return pairs.map(({ giverId, receiverId }) => ({ _id: randomUUID(), eventId, giverId, receiverId, assignedAt: at }))
}

async function writeDraw(
  draw: DrawDocument,
  documents: AssignmentDocument[],
  session?: ClientSession
): Promise<void> {
  try {
    await (await draws()).insertOne(draw, { session })
  } catch (error) {
    if (duplicateKeyField(error)) throw new DrawAlreadyFinalizedError()
    throw error
  }
  // Leftovers from an interrupted standalone write are not part of any draw.
  await (await assignments()).deleteMany({ eventId: draw._id }, { session })
  await (await assignments()).insertMany(documents, { session })
}

export const mongoAssignmentRepository: AssignmentRepository = {
  async saveFinalized(eventId, pairs) {
    const finalizedAt = new Date()
    const draw: DrawDocument = { _id: eventId, finalizedAt, assignmentCount: pairs.length }
    const documents = buildDocuments(eventId, pairs, finalizedAt)

    try {
      await withTransaction((session) => writeDraw(draw, documents, session))
    } catch (error) {
      if (!isTransactionUnsupported(error)) throw error
      // Standalone server: the draw document is the lock; undo it on failure.
      try {
        await writeDraw(draw, documents)
      } catch (writeError) {
        if (!(writeError instanceof DrawAlreadyFinalizedError)) {
          await (await draws()).deleteOne({ _id: eventId, finalizedAt })
        }
        throw writeError
      }
    }
    return { finalizedAt: iso(finalizedAt), assignments: pairs.map(({ giverId, receiverId }) => ({ giverId, receiverId })) }
  },

  async getStatus(eventId) {
    const draw = await (await draws()).findOne({ _id: eventId })
    return draw
      ? { finalized: true, finalizedAt: iso(draw.finalizedAt), assignmentCount: draw.assignmentCount }
      : { finalized: false, finalizedAt: null, assignmentCount: 0 }
  },

  async findAll(eventId) {
    if (!(await (await draws()).findOne({ _id: eventId }))) return []
    const documents = await (await assignments()).find({ eventId }).toArray()
    return documents.map(toIds)
  },

  async findByGiverId(eventId, giverId) {
    if (!(await (await draws()).findOne({ _id: eventId }))) return null
    const document = await (await assignments()).findOne({ eventId, giverId })
    return document ? toIds(document) : null
  },

  async clear(eventId) {
    const clearAll = async (session?: ClientSession): Promise<number> => {
      // The draw document goes first: once it is gone, no reader trusts the
      // remaining assignments, even if deleting them were interrupted.
      await (await draws()).deleteOne({ _id: eventId }, { session })
      return (await (await assignments()).deleteMany({ eventId }, { session })).deletedCount
    }
    try {
      return await withTransaction((session) => clearAll(session))
    } catch (error) {
      if (!isTransactionUnsupported(error)) throw error
      return clearAll()
    }
  }
}
