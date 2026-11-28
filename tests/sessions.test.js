import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import { registerOrganizer } from '../server/services/organizer-account-service.js'
import {
  createSession,
  resolveSession,
  revokeAllSessions,
  revokeSession
} from '../server/services/session-service.js'

const newOrganizer = () =>
  registerOrganizer({
    fullName: 'Session Tester',
    email: `session${Date.now()}${Math.floor(Math.random() * 1e6)}@example.com`,
    password: 'Holly-jolly-24'
  })

describe('organizer sessions', () => {
  afterEach(() => mock.timers.reset())

  it('issues an opaque token that resolves to the organizer', async () => {
    const organizer = await newOrganizer()
    const { token, session } = await createSession(organizer.id, { ttlSeconds: 60 })
    assert.match(token, /^[A-Za-z0-9_-]{43}$/)
    assert.deepEqual(Object.keys(session).sort(), ['createdAt', 'expiresAt'])
    const resolved = await resolveSession(token)
    assert.equal(resolved.organizer.id, organizer.id)
    assert.equal(resolved.organizer.passwordHash, undefined)
  })

  it('rejects unknown, empty and oversized tokens', async () => {
    assert.equal(await resolveSession('not-a-real-session-token'), null)
    assert.equal(await resolveSession(''), null)
    assert.equal(await resolveSession(undefined), null)
    assert.equal(await resolveSession('x'.repeat(500)), null)
  })

  it('expires exactly at expiresAt and stays gone', async () => {
    const organizer = await newOrganizer()
    mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-01T09:00:00Z') })
    const { token, session } = await createSession(organizer.id, { ttlSeconds: 8 * 60 * 60 })
    assert.equal(session.expiresAt, '2026-12-01T17:00:00.000Z')

    mock.timers.tick(8 * 60 * 60 * 1000 - 1)
    assert.ok(await resolveSession(token), 'session ended early')

    mock.timers.tick(1)
    assert.equal(await resolveSession(token), null, 'session outlived its expiry')

    mock.timers.setTime(Date.parse('2026-12-01T10:00:00Z'))
    assert.equal(await resolveSession(token), null, 'expired session was not deleted')
  })

  it('revokes one session or all sessions of an organizer', async () => {
    const organizer = await newOrganizer()
    const first = await createSession(organizer.id, { ttlSeconds: 60 })
    const second = await createSession(organizer.id, { ttlSeconds: 60 })
    assert.equal(await revokeSession(first.token), true)
    assert.equal(await resolveSession(first.token), null)
    assert.ok(await resolveSession(second.token))
    assert.equal(await revokeAllSessions(organizer.id), 1)
    assert.equal(await resolveSession(second.token), null)
    assert.equal(await revokeSession(second.token), false)
  })
})
