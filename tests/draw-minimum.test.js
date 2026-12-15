import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { resolveMinParticipants } from '../server/utils/config.ts'

describe('draw minimum', () => {
  it('never goes below 4, so nobody can deduce who drew them', () => {
    for (const value of [undefined, '', 'abc', 0, 2, 3, '3', 4]) assert.equal(resolveMinParticipants(value), 4)
    assert.equal(resolveMinParticipants('6'), 6)
  })
})
