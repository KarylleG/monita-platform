import { DrawAlreadyFinalizedError } from '../errors.js'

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

const draws = new Map() // eventId -> { finalizedAt, pairs: Map<giverId, receiverId> }

const toList = (pairs) =>
  [...pairs.entries()].map(([giverId, receiverId]) => ({ giverId, receiverId }))

/** @type {import('../contracts.js').AssignmentRepository} */
export const assignmentRepository = {
  async saveFinalized(eventId, pairs) {
    if (draws.has(eventId)) throw new DrawAlreadyFinalizedError()
    const draw = {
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
    const draw = draws.get(eventId)
    if (!draw?.pairs.has(giverId)) return null
    return { giverId, receiverId: draw.pairs.get(giverId) }
  },

  async clear(eventId) {
    const draw = draws.get(eventId)
    draws.delete(eventId)
    return draw ? draw.pairs.size : 0
  }
}
