import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { chooseStorage } from '../server/repositories/storage-choice.ts'

describe('storage choice', () => {
  it('refuses temporary storage in production', () => {
    assert.throws(() => chooseStorage({ mongoConfigured: false, production: true }), /MONGODB_URI is required/)
    assert.throws(() => chooseStorage({ mongoConfigured: false, production: true, allowMemoryStorage: 'false' }), /MONGODB_URI/)
  })

  it('allows it in development or when explicitly accepted', () => {
    assert.equal(chooseStorage({ mongoConfigured: false, production: false }), 'memory')
    assert.equal(chooseStorage({ mongoConfigured: false, production: true, allowMemoryStorage: 'true' }), 'memory')
    assert.equal(chooseStorage({ mongoConfigured: true, production: true }), 'mongodb')
  })
})
