import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { hashPassword, needsRehash, verifyAgainstDummy, verifyPassword } from '../server/utils/passwords.js'

describe('password hashing', () => {
  it('produces an Argon2id PHC string, not the password', async () => {
    const hash = await hashPassword('Correct horse 42')
    assert.match(hash, /^\$argon2id\$v=19\$m=19456,t=2,p=1\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/)
    assert.ok(!hash.includes('Correct horse 42'))
  })

  it('uses a fresh salt for every hash', async () => {
    const [a, b] = await Promise.all([hashPassword('same password 1'), hashPassword('same password 1')])
    assert.notEqual(a, b)
  })

  it('verifies the right password and rejects others', async () => {
    const hash = await hashPassword('Snowflake-2026')
    assert.equal(await verifyPassword('Snowflake-2026', hash), true)
    assert.equal(await verifyPassword('snowflake-2026', hash), false)
    assert.equal(await verifyPassword('Snowflake-2026 ', hash), false)
  })

  it('returns false instead of throwing for malformed input', async () => {
    const hash = await hashPassword('Snowflake-2026')
    assert.equal(await verifyPassword('Snowflake-2026', 'not-a-hash'), false)
    assert.equal(await verifyPassword('Snowflake-2026', hash.replace('argon2id', 'argon2i')), false)
    assert.equal(await verifyPassword('', hash), false)
    assert.equal(await verifyPassword(undefined, hash), false)
    assert.equal(await verifyPassword('Snowflake-2026', null), false)
  })

  it('refuses to hash empty or oversized passwords', async () => {
    await assert.rejects(hashPassword(''), TypeError)
    await assert.rejects(hashPassword('a'.repeat(2000)), RangeError)
  })

  it('flags hashes made with weaker parameters', async () => {
    assert.equal(needsRehash(await hashPassword('Snowflake-2026')), false)
    assert.equal(needsRehash('$argon2id$v=19$m=4096,t=1,p=1$c2FsdHNhbHQ$aGFzaGhhc2g'), true)
    assert.equal(needsRehash('garbage'), true)
  })

  it('dummy verification always fails', async () => {
    assert.equal(await verifyAgainstDummy('anything at all 1'), false)
    assert.equal(await verifyAgainstDummy(undefined), false)
  })
})
