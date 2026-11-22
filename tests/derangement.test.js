import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  findDerangementProblems,
  generateDerangement,
  sattoloCycle
} from '../server/utils/derangement.js'

const ids = (n) => Array.from({ length: n }, (_, i) => `p${i}`)

describe('generateDerangement', () => {
  it('satisfies every invariant for group sizes 2 to 50', () => {
    for (let n = 2; n <= 50; n++) {
      for (let run = 0; run < 200; run++) {
        const people = ids(n)
        const pairs = generateDerangement(people)
        assert.deepEqual(findDerangementProblems(people, pairs), [])
      }
    }
  })

  it('never assigns anyone to themselves', () => {
    for (let run = 0; run < 5000; run++) {
      for (const { giverId, receiverId } of generateDerangement(ids(3))) {
        assert.notEqual(giverId, receiverId)
      }
    }
  })

  it('gives every participant exactly one recipient and one giver', () => {
    const people = ids(25)
    const pairs = generateDerangement(people)
    assert.equal(new Set(pairs.map((p) => p.giverId)).size, people.length)
    assert.equal(new Set(pairs.map((p) => p.receiverId)).size, people.length)
  })

  it('is uniform over all 9 derangements of 4 participants', () => {
    const trials = 45000
    const counts = new Map()
    for (let run = 0; run < trials; run++) {
      const key = generateDerangement(ids(4)).map((p) => p.receiverId).join(',')
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    assert.equal(counts.size, 9, 'all derangements of 4 must be reachable')
    const expected = trials / 9
    for (const count of counts.values()) {
      // 5000 expected per outcome; +-10% is ~13 standard deviations.
      assert.ok(Math.abs(count - expected) < expected * 0.1, `skewed count ${count}`)
    }
  })

  it('falls back to a valid single cycle when attempts are exhausted', () => {
    const people = ids(10)
    const pairs = generateDerangement(people, { maxAttempts: 0 })
    assert.deepEqual(findDerangementProblems(people, pairs), [])
  })

  it('rejects fewer than two participants and duplicate ids', () => {
    assert.throws(() => generateDerangement([]), RangeError)
    assert.throws(() => generateDerangement(['only']), RangeError)
    assert.throws(() => generateDerangement(['a', 'a', 'b']), RangeError)
  })
})

describe('sattoloCycle', () => {
  it('never leaves an element in place', () => {
    for (let run = 0; run < 2000; run++) {
      const perm = sattoloCycle([0, 1, 2, 3, 4, 5])
      perm.forEach((value, index) => assert.notEqual(value, index))
    }
  })
})

describe('findDerangementProblems', () => {
  it('reports self-assignment and duplicate recipients', () => {
    const problems = findDerangementProblems(['a', 'b', 'c'], [
      { giverId: 'a', receiverId: 'b' },
      { giverId: 'b', receiverId: 'b' },
      { giverId: 'c', receiverId: 'a' }
    ])
    assert.ok(problems.includes('Participant assigned to themselves'))
    assert.ok(problems.includes('Participant receives more than one gift'))
  })
})
