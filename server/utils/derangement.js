import { randomInt } from 'node:crypto'

/**
 * Random derangement generation for Monito-Monita assignments.
 *
 * A derangement is a permutation with no fixed points: everyone gives to
 * exactly one person, everyone receives from exactly one person, and nobody
 * draws themselves.
 *
 * Strategy
 * 1. Fisher-Yates shuffle with a CSPRNG (`crypto.randomInt`), which yields
 *    every permutation with equal probability and without modulo bias.
 * 2. Rejection sampling: discard shuffles that contain a fixed point. About
 *    1/e (~36.8%) of permutations are derangements, so ~2.7 attempts are
 *    expected and the accepted result is uniform over all derangements.
 * 3. Safety net: if `maxAttempts` is ever exhausted (probability around
 *    1e-20 at the default), fall back to Sattolo's algorithm, which always
 *    produces a single-cycle permutation and is therefore a derangement.
 *
 * Unlike picking each recipient independently at random, this can never
 * paint itself into a corner (e.g. the last giver being left with only
 * themselves) and never produces duplicate recipients.
 */

export const DEFAULT_MAX_ATTEMPTS = 100

/** In-place Fisher-Yates shuffle using a cryptographically secure RNG. */
export function secureShuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = randomInt(i + 1) // 0 <= j <= i
    ;[array[i], array[j]] = [array[j], array[i]]
  }
  return array
}

/** Sattolo's algorithm: uniform random cyclic permutation (no fixed points). */
export function sattoloCycle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = randomInt(i) // 0 <= j < i, so element i always moves
    ;[array[i], array[j]] = [array[j], array[i]]
  }
  return array
}

function hasFixedPoint(permutation) {
  return permutation.some((value, index) => value === index)
}

/**
 * Returns a random derangement of `ids` as `[{ giverId, receiverId }]`.
 *
 * @param {Array<string>} ids  Unique participant ids (at least 2).
 * @param {object} [options]
 * @param {number} [options.maxAttempts]
 * @throws {RangeError} for fewer than two ids or duplicate ids.
 */
export function generateDerangement(ids, { maxAttempts = DEFAULT_MAX_ATTEMPTS } = {}) {
  if (!Array.isArray(ids) || ids.length < 2) {
    throw new RangeError('A derangement needs at least two participants')
  }
  if (new Set(ids).size !== ids.length) {
    throw new RangeError('Participant ids must be unique')
  }

  const indices = ids.map((_, index) => index)
  let permutation = null

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = secureShuffle([...indices])
    if (!hasFixedPoint(candidate)) {
      permutation = candidate
      break
    }
  }
  if (!permutation) permutation = sattoloCycle([...indices])

  const pairs = ids.map((giverId, index) => ({ giverId, receiverId: ids[permutation[index]] }))
  assertValidDerangement(ids, pairs)
  return pairs
}

/**
 * Checks every Monito-Monita invariant for a set of pairs.
 * @returns {string[]} problems found (empty when valid).
 */
export function findDerangementProblems(ids, pairs) {
  const problems = []
  const idSet = new Set(ids)
  const givers = new Set()
  const receivers = new Set()

  if (pairs.length !== ids.length) {
    problems.push(`Expected ${ids.length} assignments, got ${pairs.length}`)
  }
  for (const { giverId, receiverId } of pairs) {
    if (!idSet.has(giverId) || !idSet.has(receiverId)) problems.push('Unknown participant in assignment')
    if (giverId === receiverId) problems.push('Participant assigned to themselves')
    if (givers.has(giverId)) problems.push('Participant gives more than one gift')
    if (receivers.has(receiverId)) problems.push('Participant receives more than one gift')
    givers.add(giverId)
    receivers.add(receiverId)
  }
  if (givers.size !== idSet.size) problems.push('Not every participant is a giver')
  if (receivers.size !== idSet.size) problems.push('Not every participant is a receiver')
  return problems
}

export function assertValidDerangement(ids, pairs) {
  const problems = findDerangementProblems(ids, pairs)
  if (problems.length > 0) {
    throw new Error(`Invalid assignment set: ${problems.join('; ')}`)
  }
}
