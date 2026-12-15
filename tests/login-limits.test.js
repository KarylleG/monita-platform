import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { withLoginLimits } from '../server/utils/auth-rate-limits.ts'
import { createRateLimiter } from '../server/utils/rate-limiter.ts'

describe('login limits', () => {
  const setup = () => {
    const headers = {}
    const event = {
      context: {},
      node: {
        req: { headers: {}, socket: { remoteAddress: '192.0.2.1' } },
        res: { setHeader: (name, value) => { headers[name.toLowerCase()] = value } }
      }
    }
    const limiters = {
      account: createRateLimiter({ limit: 5, windowMs: 60_000 }),
      ip: createRateLimiter({ limit: 50, windowMs: 60_000 })
    }
    const login = (result, email = 'ana@example.com') => withLoginLimits(event, limiters, email, async () => {
      await new Promise((resolve) => setTimeout(resolve, 5))
      if (result instanceof Error) throw result
      return result
    })
    return { headers, limiters, login }
  }

  it('checks only 5 of 40 simultaneous wrong passwords', async () => {
    const { headers, login } = setup()
    const results = await Promise.allSettled(Array.from({ length: 40 }, () => login(null)))
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 5)
    assert.ok(results.filter((r) => r.status === 'rejected').every((r) => r.reason.statusCode === 429))
    assert.ok(Number(headers['retry-after']) > 0)
  })

  it('does not count successful sign-ins against a shared network', async () => {
    const { limiters, login } = setup()
    for (let i = 0; i < 60; i++) assert.ok(await login({ id: i }, `user${i}@example.com`))
    assert.equal(limiters.ip.check('192.0.2.1').limited, false)
  })

  it('a success clears earlier failures', async () => {
    const { login } = setup()
    for (let i = 0; i < 4; i++) await login(null)
    assert.ok(await login({ id: 1 }))
    for (let i = 0; i < 5; i++) assert.equal(await login(null), null)
    await assert.rejects(login(null), (error) => error.statusCode === 429)
  })

  it('does not count attempts that failed because of an outage', async () => {
    const { login } = setup()
    for (let i = 0; i < 10; i++) await assert.rejects(login(new Error('database down')), /database down/)
    assert.equal(await login(null), null)
  })
})
