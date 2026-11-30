import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createEvent,
  findEventById,
  getEventSummary,
  getPublicEventPreview,
  registrationState,
  updateEventDetails
} from '../server/services/event-service.ts'
import { registerParticipantAccount } from '../server/services/participant-account-service.ts'
import { joinEvent } from '../server/services/participant-service.ts'
import { validateEventCreation, validateEventUpdate } from '../server/utils/event-validation.ts'

const PASSWORD = 'Holly-jolly-24'
const uniqueEmail = (name) => `${name}${Date.now()}${Math.floor(Math.random() * 1e6)}@example.com`
const newAccount = (name) => registerParticipantAccount({ fullName: name, email: uniqueEmail(name), password: PASSWORD })
const join = (account, event) => joinEvent(account, { eventCode: event.joinCode, wishlist: '', dislikes: '', notes: '' })
const closedWith = (reason) => (error) => error.statusCode === 409 && error.data.code === 'REGISTRATION_CLOSED' && error.data.details.reason === reason

describe('event registration rules', () => {
  it('open by default, closed by drawn names, the organizer or a past deadline', () => {
    const open = { registrationStatus: 'open', registrationDeadline: '' }
    const notDrawn = { finalized: false }
    assert.deepEqual(registrationState(open, notDrawn), { registrationOpen: true, registrationClosedReason: null })
    assert.equal(registrationState(open, { finalized: true }).registrationClosedReason, 'names-drawn')
    assert.equal(registrationState({ ...open, registrationStatus: 'closed' }, notDrawn).registrationClosedReason, 'closed-by-organizer')
    // The deadline day itself is still open (UTC).
    assert.equal(registrationState({ ...open, registrationDeadline: '2026-12-10' }, notDrawn, '2026-12-10').registrationOpen, true)
    assert.equal(registrationState({ ...open, registrationDeadline: '2026-12-10' }, notDrawn, '2026-12-11').registrationClosedReason, 'deadline-passed')
  })

  it('stores budget and deadline, and reports registration state to organizers and the public', async () => {
    const created = await createEvent('rules-organizer', validateEventCreation({
      name: 'Budget party', exchangeDate: '2099-12-20', giftBudget: '₱500', registrationDeadline: '2099-12-15'
    }))
    assert.equal(created.giftBudget, '₱500')
    assert.equal(created.registrationDeadline, '2099-12-15')
    assert.equal(created.registrationStatus, 'open')
    const record = await findEventById(created.id)
    const summary = await getEventSummary(record, { minimumRequired: 3 })
    assert.equal(summary.registrationOpen, true)
    const preview = await getPublicEventPreview(record)
    assert.equal(preview.giftBudget, '₱500')
    assert.equal(preview.organizerId, undefined)
  })

  it('refuses to join a closed event or one whose deadline has passed', async () => {
    const closed = await createEvent('rules-organizer', { name: 'Closed party' })
    await updateEventDetails(closed.id, { registrationStatus: 'closed' })
    await assert.rejects(join(await newAccount('late'), closed), closedWith('closed-by-organizer'))

    const reopened = await updateEventDetails(closed.id, { registrationStatus: 'open' })
    assert.equal(reopened.registrationStatus, 'open')
    await join(await newAccount('ontime'), closed)

    const past = await createEvent('rules-organizer', { name: 'Past party', registrationDeadline: '2000-01-01' })
    await assert.rejects(join(await newAccount('tardy'), past), closedWith('deadline-passed'))
  })

  it('validates the new event fields', () => {
    const invalid = (fn) => assert.throws(fn, (error) => error.statusCode === 400)
    invalid(() => validateEventCreation({ name: 'Party', giftBudget: 'x'.repeat(41) }))
    invalid(() => validateEventCreation({ name: 'Party', registrationDeadline: '2026-02-30' }))
    invalid(() => validateEventCreation({ name: 'Party', exchangeDate: '2026-12-20', registrationDeadline: '2026-12-21' }))
    // Status can only be changed on an existing event, and only to open/closed.
    invalid(() => validateEventCreation({ name: 'Party', registrationStatus: 'closed' }))
    invalid(() => validateEventUpdate({ registrationStatus: 'drawn' }))
    // A new deadline is checked against the stored exchange date.
    invalid(() => validateEventUpdate({ registrationDeadline: '2026-12-25' }, { exchangeDate: '2026-12-20', registrationDeadline: '' }))
    assert.deepEqual(validateEventUpdate({ registrationStatus: 'closed' }), { registrationStatus: 'closed' })
  })
})
