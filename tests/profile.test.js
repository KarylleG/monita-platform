import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createEvent } from '../server/services/event-service.ts'
import {
  findParticipantAccount,
  registerParticipantAccount,
  updateParticipantProfile
} from '../server/services/participant-account-service.ts'
import { joinEvent, listEventParticipants } from '../server/services/participant-service.ts'
import { validateProfileUpdate } from '../server/utils/account-validation.ts'

const PASSWORD = 'Holly-jolly-24'
const uniqueEmail = (name) => `${name}${Date.now()}${Math.floor(Math.random() * 1e6)}@example.com`

describe('participant profile', () => {
  it('renames the account and the name its organizers see', async () => {
    const account = await registerParticipantAccount({ fullName: 'Old Name', email: uniqueEmail('rename'), password: PASSWORD })
    const event = await createEvent('profile-organizer', { name: 'Profile party' })
    await joinEvent(account, { eventCode: event.joinCode, wishlist: 'Tea', dislikes: '', notes: '' })

    const updated = await updateParticipantProfile(account.id, { fullName: 'New Name' })
    assert.equal(updated.fullName, 'New Name')
    assert.equal(updated.passwordHash, undefined)
    assert.equal(updated.status, undefined)
    assert.equal((await findParticipantAccount(account.id)).fullName, 'New Name')
    assert.deepEqual((await listEventParticipants(event.id)).map((p) => p.fullName), ['New Name'])
  })

  it('accepts only a valid full name', () => {
    assert.deepEqual(validateProfileUpdate({ fullName: '  Ana Cruz ' }), { fullName: 'Ana Cruz' })
    const fails = (body) => assert.throws(() => validateProfileUpdate(body), (error) => error.statusCode === 400)
    fails({ fullName: 'A' })
    fails({})
    fails({ fullName: 'Ana', email: 'someone@else.com' })
    fails({ fullName: 'Ana', passwordHash: 'x' })
    fails({ fullName: 'Ana', status: 'active' })
  })
})
