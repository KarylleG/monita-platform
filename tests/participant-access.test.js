import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import { createEvent } from '../server/services/event-service.js'
import {
  authenticateParticipant,
  generateUniquePersonalCode,
  hashPersonalCode,
  isCodeInUse
} from '../server/services/participant-access-service.js'
import { deleteParticipant, registerParticipant } from '../server/services/participant-service.js'
import {
  createParticipantSession,
  resolveParticipantSession,
  revokeParticipantSession
} from '../server/services/participant-session-service.js'
import { MEMORABLE_CODE_PATTERN } from '../server/utils/memorable-codes.js'

const email = (name) => `${name}${Date.now()}${Math.floor(Math.random() * 1e6)}@example.com`
const join = async (eventCode, fullName, address = email(fullName.toLowerCase())) =>
  registerParticipant({ eventCode, fullName, email: address, wishlist: '', dislikes: '', notes: '' })

describe('participant personal access codes', () => {
  afterEach(() => mock.timers.reset())

  it('issues a WORD-4DIGITS code and a separate random session token', async () => {
    const event = await createEvent('o', { name: 'Codes' })
    const result = await join(event.joinCode, 'Ana')
    assert.match(result.accessCode, MEMORABLE_CODE_PATTERN)
    assert.match(result.accessToken, /^[A-Za-z0-9_-]{43}$/)
    assert.notEqual(result.accessCode, result.accessToken)
    assert.notEqual(result.accessCode, event.joinCode, 'personal code equals the event code')
  })

  it('never stores or returns the code itself', async () => {
    const event = await createEvent('o', { name: 'Hidden' })
    const { participant, accessCode } = await join(event.joinCode, 'Ben')
    const text = JSON.stringify(participant)
    assert.ok(!text.includes(accessCode))
    assert.equal(participant.accessCodeHash, undefined)
  })

  it('gives every participant a different code that never matches an event code', async () => {
    const event = await createEvent('o', { name: 'Crowd' })
    const codes = new Set()
    for (let i = 0; i < 150; i++) codes.add((await join(event.joinCode, `P${i}`)).accessCode)
    assert.equal(codes.size, 150)
    for (const code of codes) assert.ok(await isCodeInUse(code))
    const fresh = await generateUniquePersonalCode()
    assert.ok(!codes.has(fresh))
  })

  it('signs in only with the matching email and code', async () => {
    const event = await createEvent('o', { name: 'Sign in' })
    const address = email('cara')
    const { participant, accessCode } = await join(event.joinCode, 'Cara', address)
    const loose = ` ${accessCode.toLowerCase().replace('-', ' ')} `
    assert.equal((await authenticateParticipant(address, accessCode))?.id, participant.id)
    assert.equal((await authenticateParticipant(address, loose))?.id, participant.id)
    assert.equal(await authenticateParticipant(email('someone'), accessCode), null, 'code worked with another email')
    assert.equal(await authenticateParticipant(address, 'MERRY-0000'), null)
    assert.equal(await authenticateParticipant(address, 'not a code'), null)
    assert.equal(await authenticateParticipant(address, event.joinCode), null, 'event code worked as a personal code')
  })

  it('hashes codes in their own namespace', () => {
    assert.match(hashPersonalCode('GIFT-7319'), /^[0-9a-f]{64}$/)
    assert.notEqual(hashPersonalCode('GIFT-7319'), hashPersonalCode('GIFT-7310'))
  })
})

describe('participant sessions', () => {
  afterEach(() => mock.timers.reset())

  it('resolve to the participant until revoked', async () => {
    const event = await createEvent('o', { name: 'Sessions' })
    const { participant, accessToken } = await join(event.joinCode, 'Dan')
    assert.equal((await resolveParticipantSession(accessToken)).id, participant.id)
    const second = await createParticipantSession(participant.id)
    assert.equal(await revokeParticipantSession(accessToken), true)
    assert.equal(await resolveParticipantSession(accessToken), null)
    assert.ok(await resolveParticipantSession(second.token), 'signing out one device ended another')
  })

  it('end when the participant withdraws', async () => {
    const event = await createEvent('o', { name: 'Withdraw' })
    const { participant, accessToken } = await join(event.joinCode, 'Eve')
    await deleteParticipant({ ...participant, eventId: event.id })
    assert.equal(await resolveParticipantSession(accessToken), null)
  })

  it('expire after 30 days', async () => {
    const event = await createEvent('o', { name: 'Expiry' })
    const { participant } = await join(event.joinCode, 'Fay')
    mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-01T00:00:00Z') })
    const { token } = await createParticipantSession(participant.id)
    mock.timers.tick(30 * 24 * 60 * 60 * 1000 - 1)
    assert.ok(await resolveParticipantSession(token))
    mock.timers.tick(1)
    assert.equal(await resolveParticipantSession(token), null)
  })

  it('reject the personal code used as a bearer token', async () => {
    const event = await createEvent('o', { name: 'Bearer' })
    const { accessCode } = await join(event.joinCode, 'Gus')
    assert.equal(await resolveParticipantSession(accessCode), null)
  })
})
