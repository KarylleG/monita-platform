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

/** One giver -> receiver pair. */
export interface DerangementPair {
  giverId: string
  receiverId: string
}

export const DEFAULT_MAX_ATTEMPTS = 100

function swap<T>(array: T[], i: number, j: number): void {
  const held = array[i] as T
  array[i] = array[j] as T
  array[j] = held
}

/** In-place Fisher-Yates shuffle using a cryptographically secure RNG. */
export function secureShuffle<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    swap(array, i, randomInt(i + 1)) // 0 <= j <= i
  }
  return array
}

/** Sattolo's algorithm: uniform random cyclic permutation (no fixed points). */
export function sattoloCycle<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    swap(array, i, randomInt(i)) // 0 <= j < i, so element i always moves
  }
  return array
}

function hasFixedPoint(permutation: readonly number[]): boolean {
  return permutation.some((value, index) => value === index)
}

/**
 * Returns a random derangement of `ids` as `[{ giverId, receiverId }]`.
 *
 * @param ids  Unique participant ids (at least 2).
 * @throws {RangeError} for fewer than two ids or duplicate ids.
 */
export function generateDerangement(
  ids: readonly string[],
  { maxAttempts = DEFAULT_MAX_ATTEMPTS }: { maxAttempts?: number } = {}
): DerangementPair[] {
  if (!Array.isArray(ids) || ids.length < 2) {
    throw new RangeError('A derangement needs at least two participants')
  }
  if (new Set(ids).size !== ids.length) {
    throw new RangeError('Participant ids must be unique')
  }

  const indices = ids.map((_, index) => index)
  let permutation: number[] | null = null

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = secureShuffle([...indices])
    if (!hasFixedPoint(candidate)) {
      permutation = candidate
      break
    }
  }
  const order = permutation ?? sattoloCycle([...indices])

  const pairs = ids.map((giverId, index) => ({ giverId, receiverId: ids[order[index] as number] as string }))
  assertValidDerangement(ids, pairs)
  return pairs
}

/**
 * Checks every Monito-Monita invariant for a set of pairs.
 * @returns problems found (empty when valid).
 */
export function findDerangementProblems(ids: readonly string[], pairs: readonly DerangementPair[]): string[] {
  const problems: string[] = []
  const idSet = new Set(ids)
  const givers = new Set<string>()
  const receivers = new Set<string>()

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

export function assertValidDerangement(ids: readonly string[], pairs: readonly DerangementPair[]): void {
  const problems = findDerangementProblems(ids, pairs)
  if (problems.length > 0) {
    throw new Error(`Invalid assignment set: ${problems.join('; ')}`)
  }
}
