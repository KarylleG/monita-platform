import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createEvent,
  deleteEvent,
  findEventById,
  findEventByJoinCode,
  getPublicEventPreview,
  listOrganizerEvents,
  normalizeJoinCode
} from '../server/services/event-service.js'
import {
  getEventParticipant,
  listEventParticipants,
  registerParticipant
} from '../server/services/participant-service.js'
import { isEventOwner } from '../server/utils/event-access.js'

const options = { minimumRequired: 3 }
const email = (name) => `${name}${Date.now()}${Math.floor(Math.random() * 1e6)}@example.com`
const join = (record, fullName) =>
  registerParticipant({ eventCode: record.joinCode, fullName, email: email(fullName.toLowerCase()), wishlist: '', dislikes: '', notes: '' })

describe('event ownership', () => {
  it('only the creator owns an event', async () => {
    const created = await createEvent('organizer-a', { name: 'Office party' })
    const record = await findEventById(created.id)
    assert.equal(isEventOwner(record, 'organizer-a'), true)
    assert.equal(isEventOwner(record, 'organizer-b'), false)
    assert.equal(isEventOwner(null, 'organizer-a'), false)
    assert.equal(isEventOwner(record, undefined), false)
    assert.equal(created.organizerId, undefined, 'owner id leaked into the organizer view')
  })

  it('lists only the organizer’s own events', async () => {
    const mine = await createEvent('list-owner', { name: 'Mine' })
    await createEvent('someone-else', { name: 'Theirs' })
    const listed = await listOrganizerEvents('list-owner', options)
    assert.deepEqual(listed.map((e) => e.id), [mine.id])
    assert.equal(listed[0].participantCount, 0)
    assert.equal(listed[0].canGenerate, false)
  })

  it('keeps participants inside their event', async () => {
    const first = await findEventById((await createEvent('o1', { name: 'First' })).id)
    const second = await findEventById((await createEvent('o2', { name: 'Second' })).id)
    const { participant } = await join(first, 'Ana')
    await join(second, 'Ben')

    assert.equal((await getEventParticipant(first.id, participant.id)).fullName, 'Ana')
    await assert.rejects(getEventParticipant(second.id, participant.id), (error) => error.statusCode === 404)
    assert.deepEqual((await listEventParticipants(second.id)).map((p) => p.fullName), ['Ben'])
  })

  it('allows the same email in different events but not twice in one', async () => {
    const first = await findEventById((await createEvent('o1', { name: 'First' })).id)
    const second = await findEventById((await createEvent('o2', { name: 'Second' })).id)
    const shared = email('shared')
    const base = { fullName: 'Sam', email: shared, wishlist: '', dislikes: '', notes: '' }
    await registerParticipant({ ...base, eventCode: first.joinCode })
    await registerParticipant({ ...base, eventCode: second.joinCode })
    await assert.rejects(
      registerParticipant({ ...base, eventCode: first.joinCode }),
      (error) => error.data.code === 'EMAIL_ALREADY_REGISTERED'
    )
  })

  it('rejects unknown event codes', async () => {
    await assert.rejects(
      registerParticipant({ eventCode: 'ZZZZZZZZZZ', fullName: 'X', email: email('x'), wishlist: '', dislikes: '', notes: '' }),
      (error) => error.statusCode === 404 && error.data.code === 'EVENT_NOT_FOUND'
    )
  })

  it('normalises join codes and previews only public fields', async () => {
    const created = await createEvent('o3', { name: 'Preview me', description: 'Bring cocoa', exchangeDate: '2026-12-20' })
    assert.equal(normalizeJoinCode(` ${created.joinCode.slice(0, 5).toLowerCase()}-${created.joinCode.slice(5)} `), created.joinCode)
    assert.equal(normalizeJoinCode('short'), null)
    assert.equal(normalizeJoinCode('O0O0O0O0O0'), null, 'look-alike characters accepted')
    const record = await findEventByJoinCode(created.joinCode.toLowerCase())
    assert.deepEqual(await getPublicEventPreview(record), {
      name: 'Preview me',
      description: 'Bring cocoa',
      exchangeDate: '2026-12-20',
      registrationOpen: true
    })
  })

  it('deleting an event removes its participants', async () => {
    const record = await findEventById((await createEvent('o4', { name: 'Short lived' })).id)
    const { participant } = await join(record, 'Gone')
    assert.equal(await deleteEvent(record.id), true)
    assert.equal(await findEventById(record.id), null)
    await assert.rejects(getEventParticipant(record.id, participant.id), (error) => error.statusCode === 404)
  })
})
