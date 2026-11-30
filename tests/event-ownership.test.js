import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createEvent,
  deleteEvent,
  findEventById,
  findEventByJoinCode,
  getPublicEventPreview,
  listOrganizerEvents
} from '../server/services/event-service.ts'
import {
  getEventParticipant,
  joinEvent,
  listEventParticipants
} from '../server/services/participant-service.ts'
import { isEventOwner } from '../server/utils/event-access.ts'

const options = { minimumRequired: 3 }
// Participant accounts are only needed as { id, fullName, email } here.
let nextAccount = 0
const account = (fullName) => ({ id: `account-${++nextAccount}-${Date.now()}`, fullName, email: `${fullName.toLowerCase()}${nextAccount}@example.com` })
const join = (record, who) => joinEvent(who, { eventCode: record.joinCode, wishlist: '', dislikes: '', notes: '' })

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
    const ana = await join(first, account('Ana'))
    await join(second, account('Ben'))

    assert.equal((await getEventParticipant(first.id, ana.id)).fullName, 'Ana')
    await assert.rejects(getEventParticipant(second.id, ana.id), (error) => error.statusCode === 404)
    assert.deepEqual((await listEventParticipants(second.id)).map((p) => p.fullName), ['Ben'])
  })

  it('does not show account links to organizers', async () => {
    const event = await findEventById((await createEvent('o5', { name: 'Private' })).id)
    const who = account('Cy')
    const registration = await join(event, who)
    const seen = await getEventParticipant(event.id, registration.id)
    assert.equal(seen.accountId, undefined)
    assert.equal(seen.email, who.email)
  })

  it('rejects unknown event codes', async () => {
    await assert.rejects(
      joinEvent(account('X'), { eventCode: 'NOTAWORD-1234', wishlist: '', dislikes: '', notes: '' }),
      (error) => error.statusCode === 404 && error.data.code === 'EVENT_NOT_FOUND'
    )
  })

  it('previews only public fields', async () => {
    const created = await createEvent('o3', { name: 'Preview me', description: 'Bring cocoa', exchangeDate: '2026-12-20' })
    const record = await findEventByJoinCode(created.joinCode.toLowerCase())
    assert.deepEqual(await getPublicEventPreview(record), {
      name: 'Preview me',
      description: 'Bring cocoa',
      exchangeDate: '2026-12-20',
      giftBudget: '',
      registrationDeadline: '',
      registrationOpen: true,
      registrationClosedReason: null
    })
  })

  it('deleting an event removes its participants', async () => {
    const record = await findEventById((await createEvent('o4', { name: 'Short lived' })).id)
    const registration = await join(record, account('Gone'))
    assert.equal(await deleteEvent(record.id), true)
    assert.equal(await findEventById(record.id), null)
    await assert.rejects(getEventParticipant(record.id, registration.id), (error) => error.statusCode === 404)
  })
})
