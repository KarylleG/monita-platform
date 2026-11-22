/**
 * In-memory assignment repository (Part 1 only).
 *
 * Holds at most one finalized draw. In Part 2 this maps naturally to a
 * `draws` row (finalized_at) plus an `assignments` table with UNIQUE
 * constraints on giver_id and receiver_id.
 *
 * `saveFinalized` checks and writes in one synchronous step, so two
 * concurrent generate requests can never both succeed.
 */

export class DrawAlreadyFinalizedError extends Error {
  constructor() {
    super('Assignments have already been finalized')
    this.name = 'DrawAlreadyFinalizedError'
  }
}

let draw = null // { finalizedAt, pairs: Map<giverId, receiverId> }

const toList = (pairs) =>
  [...pairs.entries()].map(([giverId, receiverId]) => ({ giverId, receiverId }))

export const assignmentRepository = {
  /** Persists a complete set of pairs and marks the draw as finalized. */
  async saveFinalized(pairs) {
    if (draw) throw new DrawAlreadyFinalizedError()
    draw = {
      finalizedAt: new Date().toISOString(),
      pairs: new Map(pairs.map(({ giverId, receiverId }) => [giverId, receiverId]))
    }
    return { finalizedAt: draw.finalizedAt, assignments: toList(draw.pairs) }
  },

  async getStatus() {
    return draw
      ? { finalized: true, finalizedAt: draw.finalizedAt, assignmentCount: draw.pairs.size }
      : { finalized: false, finalizedAt: null, assignmentCount: 0 }
  },

  async findAll() {
    return draw ? toList(draw.pairs) : []
  },

  async findByGiverId(giverId) {
    if (!draw || !draw.pairs.has(giverId)) return null
    return { giverId, receiverId: draw.pairs.get(giverId) }
  },

  /** Removes the draw. Returns the number of assignments deleted. */
  async clear() {
    const removed = draw ? draw.pairs.size : 0
    draw = null
    return removed
  }
}
