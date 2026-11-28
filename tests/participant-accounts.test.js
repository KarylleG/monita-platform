import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import { generateAssignments, getAssignmentForGiver } from '../server/services/assignment-service.js'
import { createEvent } from '../server/services/event-service.js'
import {
  authenticateParticipantAccount,
  registerParticipantAccount
} from '../server/services/participant-account-service.js'
import {
  joinEvent,
  listAccountRegistrations,
  updateRegistration,
  withdrawRegistration
} from '../server/services/participant-service.js'
import {
  createParticipantSession,
  resolveParticipantSession,
  revokeParticipantSession
} from '../server/services/participant-session-service.js'
import { participantRepository } from '../server/repositories/index.js'
import { ownsRegistration } from '../server/utils/registration-access.js'

const PASSWORD = 'Holly-jolly-24'
const uniqueEmail = (name) => `${name}${Date.now()}${Math.floor(Math.random() * 1e6)}@example.com`
const newAccount = (fullName) => registerParticipantAccount({ fullName, email: uniqueEmail(fullName.toLowerCase()), password: PASSWORD })
const prefs = (wishlist) => ({ wishlist, dislikes: '', notes: '' })

describe('participant accounts', () => {
  it('register once, sign in with email and password, never expose the hash', async () => {
    const maria = await newAccount('Maria Santos')
    assert.equal(maria.passwordHash, undefined)
    assert.equal((await authenticateParticipantAccount(maria.email, PASSWORD))?.id, maria.id)
    assert.equal(await authenticateParticipantAccount(maria.email, 'Wrong-pass-99'), null)
    assert.equal(await authenticateParticipantAccount(uniqueEmail('nobody'), PASSWORD), null)
  })

  it('reject a second account with the same email', async () => {
    const email = uniqueEmail('dup')
    await registerParticipantAccount({ fullName: 'First', email, password: PASSWORD })
    await assert.rejects(
      registerParticipantAccount({ fullName: 'Second', email, password: PASSWORD }),
      (error) => error.statusCode === 409 && error.data.code === 'EMAIL_ALREADY_REGISTERED'
    )
  })
})

describe('one account, many gift exchanges', () => {
  it('joins several events with one account and lists them all', async () => {
    const maria = await newAccount('Maria Santos')
    const family = await createEvent('org', { name: 'Family Christmas Exchange' })
    const office = await createEvent('org', { name: 'Office Christmas Party' })
    const friends = await createEvent('org', { name: "Friends' Gift Exchange" })
    for (const event of [family, office, friends]) await joinEvent(maria, { eventCode: event.joinCode, ...prefs('') })

    const mine = await listAccountRegistrations(maria.id)
    assert.deepEqual(mine.map((r) => r.event.name).sort(), [family.name, office.name, friends.name].sort())
    assert.ok(mine.every((r) => r.fullName === 'Maria Santos' && r.email === maria.email))
  })

  it('refuses a second registration in the same event', async () => {
    const maria = await newAccount('Maria')
    const event = await createEvent('org', { name: 'Once only' })
    const first = await joinEvent(maria, { eventCode: event.joinCode, ...prefs('') })
    await assert.rejects(
      joinEvent(maria, { eventCode: event.joinCode.toLowerCase(), ...prefs('') }),
      (error) => error.statusCode === 409 && error.data.code === 'ALREADY_JOINED' && error.data.details.registrationId === first.id
    )
  })

  it('lets different accounts join the same event', async () => {
    const event = await createEvent('org', { name: 'Shared' })
    const a = await joinEvent(await newAccount('Ana'), { eventCode: event.joinCode, ...prefs('') })
    const b = await joinEvent(await newAccount('Ben'), { eventCode: event.joinCode, ...prefs('') })
    assert.notEqual(a.id, b.id)
    assert.equal(a.eventId, b.eventId)
  })

  it('keeps wishlists separate per event', async () => {
    const maria = await newAccount('Maria')
    const family = await createEvent('org', { name: 'Family' })
    const office = await createEvent('org', { name: 'Office' })
    const inFamily = await joinEvent(maria, { eventCode: family.joinCode, ...prefs('Wishlist A') })
    const inOffice = await joinEvent(maria, { eventCode: office.joinCode, ...prefs('Wishlist B') })
    await updateRegistration(await participantRepository.findById(inOffice.id), { wishlist: 'Wishlist B2' })
    assert.equal((await participantRepository.findById(inFamily.id)).wishlist, 'Wishlist A')
    assert.equal((await participantRepository.findById(inOffice.id)).wishlist, 'Wishlist B2')
  })

  it('keeps recipient assignments separate per event', async () => {
    const maria = await newAccount('Maria')
    const others = await Promise.all(['A1', 'A2', 'B1', 'B2'].map(newAccount))
    const family = await createEvent('org', { name: 'Family' })
    const office = await createEvent('org', { name: 'Office' })
    const inFamily = await joinEvent(maria, { eventCode: family.joinCode, ...prefs('A') })
    const inOffice = await joinEvent(maria, { eventCode: office.joinCode, ...prefs('B') })
    for (const who of others.slice(0, 2)) await joinEvent(who, { eventCode: family.joinCode, ...prefs('') })
    for (const who of others.slice(2)) await joinEvent(who, { eventCode: office.joinCode, ...prefs('') })

    await generateAssignments(family.id, { minimumRequired: 3 })
    const familyRecipient = (await getAssignmentForGiver(await participantRepository.findById(inFamily.id))).recipient
    assert.ok(['A1', 'A2'].includes(familyRecipient.fullName), 'family draw used someone from another event')

    await assert.rejects(getAssignmentForGiver(await participantRepository.findById(inOffice.id)), (error) => error.statusCode === 404)
    await generateAssignments(office.id, { minimumRequired: 3 })
    const officeRecipient = (await getAssignmentForGiver(await participantRepository.findById(inOffice.id))).recipient
    assert.ok(['B1', 'B2'].includes(officeRecipient.fullName), 'office draw used someone from another event')
  })

  it('leaving one event keeps the account and the other events', async () => {
    const maria = await newAccount('Maria')
    const a = await createEvent('org', { name: 'Stay' })
    const b = await createEvent('org', { name: 'Leave' })
    await joinEvent(maria, { eventCode: a.joinCode, ...prefs('') })
    const leaving = await joinEvent(maria, { eventCode: b.joinCode, ...prefs('') })
    await withdrawRegistration(await participantRepository.findById(leaving.id))
    assert.deepEqual((await listAccountRegistrations(maria.id)).map((r) => r.event.name), ['Stay'])
  })

  it('only the owning account owns a registration', async () => {
    const maria = await newAccount('Maria')
    const event = await createEvent('org', { name: 'Mine' })
    const registration = await participantRepository.findById((await joinEvent(maria, { eventCode: event.joinCode, ...prefs('') })).id)
    assert.equal(ownsRegistration(registration, maria.id), true)
    assert.equal(ownsRegistration(registration, 'someone-else'), false)
    assert.equal(ownsRegistration(null, maria.id), false)
  })
})

describe('participant sessions', () => {
  afterEach(() => mock.timers.reset())

  it('belong to the account and end on sign out', async () => {
    const maria = await newAccount('Maria')
    const { token } = await createParticipantSession(maria.id)
    assert.equal((await resolveParticipantSession(token)).account.id, maria.id)
    await revokeParticipantSession(token)
    assert.equal(await resolveParticipantSession(token), null)
  })

  it('last 12 hours normally and 30 days with keep me signed in', async () => {
    const maria = await newAccount('Maria')
    mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-01T00:00:00Z') })
    const short = await createParticipantSession(maria.id)
    const long = await createParticipantSession(maria.id, { persistent: true })
    assert.equal(short.session.expiresAt, '2026-12-01T12:00:00.000Z')
    assert.equal(long.session.expiresAt, '2026-12-31T00:00:00.000Z')
    mock.timers.tick(12 * 3_600_000)
    assert.equal(await resolveParticipantSession(short.token), null)
    assert.ok(await resolveParticipantSession(long.token))
  })
})
