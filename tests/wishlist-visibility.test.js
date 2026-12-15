import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

describe('wishlist visibility wording', () => {
  it('tells participants that the organizer can see their wishlist', () => {
    const page = readFileSync(new URL('../pages/join.vue', import.meta.url), 'utf8')
    assert.match(page, /organizer and the person who draws your name can see/)
    assert.doesNotMatch(page, /only your monito|only shown to/i)
  })
})
