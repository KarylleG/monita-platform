import type { AssignmentIds, AssignmentRepository } from '../contracts.ts'
import { DrawAlreadyFinalizedError } from '../errors.ts'

/**
 * TEMPORARY development-only draw storage (in memory), one draw per event.
 *
 * NOT persistent: finalized draws disappear when the server restarts. In a
 * database this maps to a `draws` row per event (finalized_at) plus an
 * `assignments` table with UNIQUE (event_id, giver_id) and
 * UNIQUE (event_id, receiver_id).
 *
 * `saveFinalized` checks and writes in one synchronous step, so two
 * concurrent generate requests for the same event can never both succeed.
 */

interface StoredDraw {
  finalizedAt: string
  /** giverId -> receiverId */
  pairs: Map<string, string>
}

const draws = new Map<string, StoredDraw>() // eventId -> draw

const toList = (pairs: Map<string, string>): AssignmentIds[] =>
  [...pairs.entries()].map(([giverId, receiverId]) => ({ giverId, receiverId }))

export const assignmentRepository: AssignmentRepository = {
  async saveFinalized(eventId, pairs) {
    if (draws.has(eventId)) throw new DrawAlreadyFinalizedError()
    const draw: StoredDraw = {
      finalizedAt: new Date().toISOString(),
      pairs: new Map(pairs.map(({ giverId, receiverId }) => [giverId, receiverId]))
    }
    draws.set(eventId, draw)
    return { finalizedAt: draw.finalizedAt, assignments: toList(draw.pairs) }
  },

  async getStatus(eventId) {
    const draw = draws.get(eventId)
    return draw
      ? { finalized: true, finalizedAt: draw.finalizedAt, assignmentCount: draw.pairs.size }
      : { finalized: false, finalizedAt: null, assignmentCount: 0 }
  },

  async findAll(eventId) {
    const draw = draws.get(eventId)
    return draw ? toList(draw.pairs) : []
  },

  async findByGiverId(eventId, giverId) {
    const receiverId = draws.get(eventId)?.pairs.get(giverId)
    return receiverId === undefined ? null : { giverId, receiverId }
  },

  async clear(eventId) {
    const draw = draws.get(eventId)
    draws.delete(eventId)
    return draw ? draw.pairs.size : 0
  }
}
